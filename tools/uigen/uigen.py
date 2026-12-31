#!/usr/bin/env python3
"""uigen: compact page markup -> MDL.

Writes MDL page/snippet/layout bodies from an indentation-based markup, so the semantic
HTML of the prototype (tags, classes, ARIA) stays readable. Usage:

    python3 tools/uigen/uigen.py ui/home.ui > mdlsource/...

Syntax (one node per line, children indented by two spaces):

    mdl <text>                    literal MDL at top level (grants, statements)
    open <text>                   literal MDL header, the indented body becomes `{ ... }`
    tag.cls#id(k="lit" k={expr} @click={action} :if={cond} :class={expr} :each={datasource}) text
    | text                        text node; a closing ~ keeps a space at the end, also after an element
    +Module.Snippet(P={$x})       snippet call
    data(src={$Obj})              data view (transparent wrapper)
    dialog(...) / pulse(...)      the two GitPizza widgets
    % MDL                         any native widget, passed through

In text `{Attr}` is a bound text (escaped), `{!Attr}` a bound value inside static markup.
A subtree without bindings, events or conditions is written as one element with static content.
"""
import html
import re
import sys

NATIVE = {"div", "span", "p", "ul", "ol", "li", "a", "img", "h1", "h2", "h3", "h4", "h5", "h6"}
VOID = {"img", "br", "hr", "input"}


# Links to fixed pages: go=menu gives the address and the in-app navigation.
GO = {
    "home": ("/", "Web.Home"),
    "menu": ("/p/menu", "Web.Menu"),
    "checkout": ("/p/checkout", "Web.Checkout"),
    "lookup": ("/p/lookup", "Web.Lookup"),
}


class Node:
    def __init__(self, kind, line=0):
        self.kind, self.line = kind, line
        self.tag, self.cls, self.id, self.attrs, self.text, self.kids = "div", [], None, [], "", []


def balanced(s, i, op, cl):
    depth, j, quote = 0, i, None
    while j < len(s):
        c = s[j]
        if quote:
            if c == quote:
                quote = None
        elif c == "'" and op == "{":
            quote = c
        elif c == op:
            depth += 1
        elif c == cl:
            depth -= 1
            if depth == 0:
                return j
        j += 1
    raise SyntaxError("unbalanced %s in: %s" % (op, s))


def parse_attrs(s, i):
    out = []
    while True:
        while s[i] == " ":
            i += 1
        if s[i] == ")":
            return out, i + 1
        m = re.compile(r"[@:]?[\w-]+").match(s, i)
        if not m:
            raise SyntaxError("attribute expected: " + s[i:])
        key, i = m.group(0), m.end()
        if s[i] != "=":
            out.append((key, "lit", ""))
            continue
        i += 1
        if s[i] == '"':
            j = s.index('"', i + 1)
            out.append((key, "lit", s[i + 1:j]))
            i = j + 1
        elif s[i] == "{":
            j = balanced(s, i, "{", "}")
            out.append((key, "expr", s[i + 1:j]))
            i = j + 1
        else:
            m = re.compile(r"[^ )]+").match(s, i)
            out.append((key, "lit", m.group(0)))
            i = m.end()


def parse_line(s, line):
    if s.startswith("| ") or s == "|":
        n = Node("text", line)
        n.text = s[2:-1] + " " if s.endswith("~") else s[2:]
        return n
    if s.startswith("% "):
        n = Node("raw", line)
        n.text = s[2:]
        return n
    if s.startswith("+"):
        n = Node("snippet", line)
        m = re.match(r"\+([\w.]+)", s)
        n.tag = m.group(1)
        if m.end() < len(s) and s[m.end()] == "(":
            n.attrs, _ = parse_attrs(s, m.end() + 1)
        return n
    n = Node("el", line)
    m = re.match(r"([\w-]*)((?:[.#][\w-]+)*)", s)
    n.tag = m.group(1) or "div"
    for part in re.findall(r"[.#][\w-]+", m.group(2)):
        if part[0] == ".":
            n.cls.append(part[1:])
        else:
            n.id = part[1:]
    i = m.end()
    if i < len(s) and s[i] == "(":
        n.attrs, i = parse_attrs(s, i + 1)
    n.text = s[i:].strip()
    if n.text.endswith("~"):
        n.text = n.text[:-1] + " "
    links = [v for k, _, v in n.attrs if k == "go"]
    if links:
        url, page = GO[links[0]]
        n.attrs = [a for a in n.attrs if a[0] != "go"] + [("href", "lit", url), ("@click", "expr", "SHOW PAGE " + page)]
    # React takes any text for true, so "not disabled" has to be the empty text.
    n.attrs = [("disabled", "expr", "if %s then 'disabled' else ''" % v) if k == ":disabled" else (k, t, v) for k, t, v in n.attrs]
    if n.tag == "button" and not any(k == "type" for k, _, _ in n.attrs):
        n.attrs.append(("type", "lit", "button"))
    if n.tag in ("data", "dialog", "pulse"):
        n.kind = n.tag
    return n


def logical_lines(src):
    buf = None
    for no, raw in enumerate(src.split("\n"), 1):
        if buf is not None:
            buf = (buf[0], buf[1] + " " + raw.strip())
        elif raw.strip() and not raw.strip().startswith("//"):
            buf = (no, raw.rstrip())
        else:
            continue
        if buf[1].endswith("\\"):
            buf = (buf[0], buf[1][:-1].rstrip())
            continue
        yield buf
        buf = None


class Gen:
    def __init__(self):
        self.out, self.names = [], {}

    def name(self, n, base=None):
        base = base or n.id or (n.tag + "-" + n.cls[0] if n.cls else n.tag)
        parts = [p for p in re.split(r"[^A-Za-z0-9]+", base) if p]
        base = parts[0][0].lower() + parts[0][1:] + "".join(p[0].upper() + p[1:] for p in parts[1:])
        k = self.names[base] = self.names.get(base, 0) + 1
        return base if k == 1 and not base[-1].isdigit() else "%s_%d" % (base, k)

    def w(self, ind, s):
        self.out.append("  " * ind + s)

    # -- static markup -----------------------------------------------------
    def static(self, n):
        if n.kind == "text":
            return not re.search(r"\{(?!!)[A-Za-z$]", n.text)
        if n.kind != "el" or n.tag in ("input",):
            return False
        if any(k[0] in "@:" or t == "expr" or re.search(r"\{(?!!)[A-Za-z$]", v) for k, t, v in n.attrs):
            return False
        return not re.search(r"\{(?!!)[A-Za-z$]", n.text) and all(self.static(k) for k in n.kids)

    def markup(self, n, params):
        def bind(t):
            def one(m):
                ref = m.group(1)
                if ref not in params:
                    params.append(ref)
                return "{%d}" % (params.index(ref) + 1)
            return re.sub(r"\{!([^}]+)\}", one, t)
        if n.kind == "text":
            return bind(n.text)
        a = ""
        if n.id:
            a += ' id="%s"' % n.id
        if n.cls:
            a += ' class="%s"' % " ".join(n.cls)
        for k, _, v in n.attrs:
            a += ' %s="%s"' % (k, bind(v))
        if n.tag in VOID:
            return "<%s%s>" % (n.tag, a)
        return "<%s%s>%s%s</%s>" % (n.tag, a, bind(n.text), "".join(self.markup(k, params) for k in n.kids), n.tag)

    @staticmethod
    def q(s):
        return "'" + s.replace("'", "''") + "'"

    def template(self, key, text, params):
        s = "%s: %s" % (key, self.q(text))
        if params:
            s += ", %sParams: (%s)" % (key, ", ".join("{%d} = %s" % (i + 1, p) for i, p in enumerate(params)))
        return s

    # -- nodes ---------------------------------------------------------------
    def text(self, t, ind, vis=None, cls=None):
        params = []

        def one(m):
            ref = m.group(1).lstrip("!")
            if ref not in params:
                params.append(ref)
            return "{%d}" % (params.index(ref) + 1)
        body = re.sub(r"\{(!?[A-Za-z$][^}]*)\}", one, t)
        props = ["Content: " + self.q(html.unescape(body))]
        if params:
            props.append("ContentParams: (%s)" % ", ".join("{%d} = %s" % (i + 1, p) for i, p in enumerate(params)))
        if cls:
            props.append("Class: '%s'" % cls)
        if vis:
            props.append("Visible: " + vis)
        self.w(ind, "DYNAMICTEXT %s (%s)" % (self.name(None, "text"), ", ".join(props)))

    def node(self, n, ind, repeat=False):
        getattr(self, "n_" + n.kind)(n, ind)

    def n_text(self, n, ind):
        self.text(n.text, ind)

    def n_raw(self, n, ind):
        t = n.text.replace("$NAME", self.name(None, "w"))
        if n.kids:
            self.w(ind, t + " {")
            for k in n.kids:
                self.node(k, ind + 1)
            self.w(ind, "}")
        else:
            self.w(ind, t)

    def n_snippet(self, n, ind):
        ps = [(k, v if t == "expr" else v) for k, t, v in n.attrs if k[0] != ":"]
        s = "Snippet: " + n.tag
        if ps:
            s += ", Params: (%s)" % ", ".join("%s = %s" % p for p in ps)
        vis = dict((k, v) for k, _, v in n.attrs).get(":if")
        call = "SNIPPETCALL %s (%s)" % (self.name(None, "sn" + n.tag.split(".")[-1]), s)
        if vis:
            self.w(ind, "CONTAINER %s (Class: 'gp-c', Visible: %s) { %s }" % (self.name(None, "when"), vis, call))
        else:
            self.w(ind, call)

    def n_data(self, n, ind):
        a = {k: v for k, _, v in n.attrs}
        p = "DataSource: %s, Class: 'gp-c%s'" % (a["src"], "".join(" " + c for c in n.cls))
        if ":if" in a:
            p += ", Visible: " + a[":if"]
        self.w(ind, "DATAVIEW %s (%s) {" % (self.name(None, a.get("name", "data")), p))
        for k in n.kids:
            self.node(k, ind + 1)
        self.w(ind, "}")

    def n_pulse(self, n, ind):
        a = {k: v for k, _, v in n.attrs}
        self.w(ind, "livepulse %s (intervalMs: %s, runOnLoad: %s, active: %s, onPulse: %s)" % (
            self.name(None, "pulse"), a.get("ms", "5000"), a.get("onload", "false"), a.get("active", "true"), a["@pulse"]))

    def n_dialog(self, n, ind):
        a = {k: (t, v) for k, t, v in n.attrs}
        g = lambda k, d: a.get(k, ("", d))[1]
        p = ["open: " + g("open", "true"), "tag: '%s'" % g("tag", "div"), "overlayClass: '%s'" % g("overlay", "overlay"),
             "scrimClass: '%s'" % g("scrim", "scrim"), "dialogClass: '%s'" % " ".join(n.cls), "dialogId: '%s'" % (n.id or ""),
             "alert: " + g("alert", "false"), "initialFocus: '%s'" % g("focus", ""), "dismissable: " + g("dismissable", "true")]
        if "@dismiss" in a:
            p.append("onDismiss: " + g("@dismiss", ""))
        lab = a.get("label")
        if lab:
            params = []

            def one(m):
                params.append(m.group(1))
                return "{%d}" % len(params)
            p.append(self.template("label", re.sub(r"\{([^}]+)\}", one, lab[1]), params))
        self.w(ind, "modaldialog %s (%s) {" % (self.name(n, "dialog" + (n.id or "")), ", ".join(p)))
        self.w(ind + 1, "template content {")
        for k in n.kids:
            self.node(k, ind + 2)
        self.w(ind + 1, "}")
        self.w(ind, "}")

    def n_el(self, n, ind):
        a = {k: v for k, _, v in n.attrs}
        each = a.get(":each")
        rep = "Repeat" if each else ""
        native = n.tag in NATIVE
        p = ["tagName: '%s'" % (n.tag if native else "__customTag__")]
        if not native:
            p.append("tagNameCustom: '%s'" % n.tag)
        p.append("tagUseRepeat: %s" % ("true" if each else "false"))
        if each:
            p.append("tagContentRepeatDataSource: " + each)
        kids = list(n.kids)
        if n.text:
            t = Node("text", n.line)
            t.text = n.text
            kids.insert(0, t)
        static = all(self.static(k) for k in kids)
        if static and n.tag not in VOID and kids:  # an empty element has no text template either
            params = []
            body = "".join(self.markup(k, params) for k in kids)
            p.append("tagContentMode: 'innerHTML'")
            p.append(self.template("tagContent%sHTML" % rep, body, params))
        else:
            p.append("tagContentMode: 'container'")
        if n.cls and not each:
            p.append("Class: '%s'" % " ".join(n.cls))
        if ":class" in a and not each:
            p.append("DynamicClasses: " + a[":class"])
        if ":if" in a:
            p.append("Visible: " + a[":if"])
        self.w(ind, "htmlelement %s (%s) {" % (self.name(n), ", ".join(p)))
        i = 0

        def attr(name, kind, val):
            nonlocal i
            i += 1
            if val == "":  # an empty text template is dropped, which mx reports as CE0463
                kind, val = "expr", "''"
            if kind == "expr":
                self.w(ind + 1, "attribute a%d (attributeName: '%s', attributeValueType: 'expression', attributeValueExpression%s: %s)" % (i, name, rep, val))
            else:
                params = []

                def one(m):
                    if m.group(1) not in params:
                        params.append(m.group(1))
                    return "{%d}" % (params.index(m.group(1)) + 1)
                v = re.sub(r"\{!?([A-Za-z$][^}]*)\}", one, val)
                self.w(ind + 1, "attribute a%d (attributeName: '%s', attributeValueType: 'template', %s)" % (
                    i, name, self.template("attributeValueTemplate" + rep, html.unescape(v), params)))
        if n.id:
            attr("id", "lit", n.id)
        if each and (n.cls or ":class" in a):
            base = " ".join(n.cls)
            if ":class" in a:
                attr("class", "expr", (self.q(base + " ") + " + " if base else "") + "(" + a[":class"] + ")")
            else:
                attr("class", "lit", base)
        for k, t, v in n.attrs:
            if k[0] not in "@:":
                attr(k, t, v)
        j = 0
        for k, t, v in n.attrs:
            if k[0] == "@":
                j += 1
                ev = {"click": "onClick", "keydown": "onKeyDown", "scroll": "onScroll", "submit": "onSubmit", "change": "onChange"}[k[1:].split("-")[0]]
                self.w(ind + 1, "event e%d (eventName: '%s', eventAction%s: %s, eventStopPropagation: %s, eventPreventDefault: %s)" % (
                    j, ev, rep, v, "false" if "bubble" in k else "true", "false" if "bubble" in k else "true"))
        if not static and n.tag not in VOID:
            self.w(ind + 1, "tagcontent%scontainer c {" % rep.lower())
            for k in kids:
                self.node(k, ind + 2)
            self.w(ind + 1, "}")
        self.w(ind, "}")


def parse(src):
    roots, stack = [], []
    for no, raw in logical_lines(src):
        depth = (len(raw) - len(raw.lstrip())) // 2
        s = raw.strip()
        if depth == 0:
            top = Node("top", no)
            top.text = s
            roots.append(top)
            stack = [top]
            continue
        try:
            n = parse_line(s, no)
        except Exception as e:
            raise SystemExit("line %d: %s" % (no, e))
        stack = stack[:depth]
        stack[-1].kids.append(n)
        stack.append(n)
    return roots


def main():
    src = open(sys.argv[1], encoding="utf-8").read()
    print("mdl 1;")
    print("-- Generated from %s by tools/uigen/uigen.py. Edit that file, not this one." % sys.argv[1])
    for top in parse(src):
        if top.text.startswith("mdl "):
            print(top.text[4:])
        elif top.text.startswith("open "):
            g = Gen()
            for k in top.kids:
                g.node(k, 1)
            print(top.text[5:] + " {\n" + "\n".join(g.out) + "\n};")
        else:
            raise SystemExit("line %d: top level must start with mdl/open" % top.line)


main()
