# Git Pizza MxDev

A Mendix 11.18.0 web shop for a developer-themed pizza kitchen: guests browse the menu, configure pizzas, check out,
"pay" and follow their order live. Payment, kitchen, couriers and order traffic are simulated.

- User stories: <https://mxbench.mecowhy.dev/stories.html>
- Clickable prototype (visual reference): <https://gitpizza.mecowhy.dev>

## Run

```bash
./mxcli run --local --setup --ensure-db -p GitPizza.mpr
./mxcli run --local --watch -p GitPizza.mpr
```

The app is then served on <http://localhost:8080>. `mxcli` itself is not committed; `.claude/bootstrap-mxcli.sh` fetches it.
