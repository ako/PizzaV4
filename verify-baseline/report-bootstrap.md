# Mendix Best Practices Report

**Project:** GitPizza  
**Date:** 2026-12-31 10:16:19  
**Builds:** yes  
**Overall Score:** █████████░ 93/100

## Consistency Check

Mendix's consistency check (`mx check`) found no errors.

Source: mx check. 0 error(s), 16 warning(s), 0 deprecation(s).

| Severity | Code | Count | Message | Where |
|----------|------|-------|---------|-------|
| warning | CW0055 | 8 | No 'On click' action specified. | Atlas_Core: Menu 'Tablet_Menu'; Atlas_Core: Menu 'Phone_Menu' |
| warning | CE0635 | 4 | Widgets used in a page template should not contain references to other documents | Atlas_Web_Content: Page template 'Tablet_Login' |
| warning | CW0263 | 2 | Empty template. [English, United States] | Atlas_Web_Content: Nanoflow 'ACT_Login' |
| warning | CE0582 | 1 | Widget static image is not supported in React client. Right-click this error to convert it to an alternative widget type. | Atlas_Web_Content: Page template 'Detail_Timeline' |
| warning | CE4271 | 1 | Version '6.0.0' of the module 'NanoflowCommons' is not compatible with this Mendix version. Visit the Marketplace to check for updates of 'Nanoflow Commons'. |  |

Every finding, with its element, is in `--format json`; `mxcli docker check -p <app.mpr>` prints them with mx's own wording.

## Summary

| Metric | Count |
|--------|-------|
| Errors | 0 |
| Warnings | 11 |
| Info | 16 |
| **Total** | **27** |

## Category Scores

| Category | Score | Errors | Warnings | Info |
|----------|-------|--------|----------|------|
| Security | █████████░ 96 | 0 | 1 | 1 |
| Quality | ████████░░ 88 | 0 | 0 | 12 |
| Architecture | █████████░ 99 | 0 | 0 | 1 |
| Performance | ██████████ 100 | 0 | 0 | 0 |
| Naming | █████████░ 99 | 0 | 0 | 1 |
| Design | ███████░░░ 70 | 0 | 10 | 0 |
| Other | █████████░ 99 | 0 | 0 | 1 |

## Recommendations

### Security

- Review the user role assignments for 'MyFirstModule.User' and ensure a 1:1 mapping
- ALTER APP SECURITY ( SecurityLevel: PRODUCTION ) — Production is the only level that applies entity access

### Quality

- Use the module through its public API (its USE_ME folder, example pages and exposed microflows: `show folders in Administration`) instead of rebuilding what it does, or remove it. Before removing, check that no Java code in javasource/ and no design property uses it; neither is visible to this rule.
- Describe what the page shows and who reaches it.
- Remove if unused, rename with ACT_/SCH_ prefix if it's an entry point, or add its prefix to rules.QUAL004.options.entry_point_prefixes in lint-config.yaml.
- Give the page a URL — `Url: 'home_web'` on CREATE PAGE, or the URL property in Studio Pro — so it is reachable at /p/home_web. Disable CONV019 in .claude/lint-config.yaml if this app deliberately has no deep links.

### Architecture

- Plan one module per business area up front (bootstrap-app); re-run lint once the app has grown.

### Naming

- Rename the page to include a suffix indicating its purpose, e.g., 'Home_Web_Overview'

### Design

- Set the image's alternative text to what it shows or does, e.g. 'Company logo' or 'Photo of the product'.

## Detailed Findings

| Rule | Severity | Location | Message |
|------|----------|----------|--------|
| SEC013 | warning | ProjectSecurity | Security level is Off, so the runtime ignores the project's 1 page granted to roles, 2 demo users: every user can open every page and read every row, and no demo user is created |
| CONV029 | info | Administration | Marketplace module Administration is installed but nothing in the app uses it: none of its 21 documents is referenced from the app's modules, navigation, settings or a Marketplace module the app uses, and the app's pages carry none of its CSS classes and none of the pluggable widgets it styles. |
| CONV029 | info | Atlas_Web_Content | Marketplace module Atlas_Web_Content is installed but nothing in the app uses it: none of its 89 documents is referenced from the app's modules, navigation, settings or a Marketplace module the app uses, and the app's pages carry none of its CSS classes and none of the pluggable widgets it styles. |
| CONV029 | info | DataWidgets | Marketplace module DataWidgets is installed but nothing in the app uses it: none of its 5 documents is referenced from the app's modules, navigation, settings or a Marketplace module the app uses, and the app's pages carry none of its CSS classes and none of the pluggable widgets it styles. |
| CONV029 | info | FeedbackModule | Marketplace module FeedbackModule is installed but nothing in the app uses it: none of its 51 documents is referenced from the app's modules, navigation, settings or a Marketplace module the app uses, and the app's pages carry none of its CSS classes and none of the pluggable widgets it styles. |
| CONV029 | info | NanoflowCommons | Marketplace module NanoflowCommons is installed but nothing in the app uses it: none of its 50 documents is referenced from the app's modules, navigation, settings or a Marketplace module the app uses, and the app's pages carry none of its CSS classes and none of the pluggable widgets it styles. |
| CONV029 | info | WebActions | Marketplace module WebActions is installed but nothing in the app uses it: none of its 9 documents is referenced from the app's modules, navigation, settings or a Marketplace module the app uses, and the app's pages carry none of its CSS classes and none of the pluggable widgets it styles. |
| ARCH004 | info |  | Multi-context module check did not run: the app's documents form 0 cluster(s), all under 3 documents, which is too few to tell contexts apart; split modules by business area while planning instead. This is not a pass. |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image11 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image13 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image14 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image15 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image16 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image18 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image20 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image7 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image8 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| A11Y001 | warning | MyFirstModule.Home_Web | Image image9 on MyFirstModule.Home_Web has no alternative text (WCAG 1.1.1): it renders as an image with no name |
| CONV003 | info | MyFirstModule.Home_Web | Page 'Home_Web' does not end with a recognized suffix (_NewEdit, _View, _Overview, _Select, _Details, _Dashboard) |
| CONV008 | info | ProjectSecurity | Module role 'MyFirstModule.User' is mapped to 2 user roles: Administrator, User. Each module role should map to exactly one user role. |
| CONV019 | info | MyFirstModule.Home_Web | Page 'MyFirstModule.Home_Web' is reachable from navigation (the home page of the 'Responsive' profile, the 'Home' menu item in the 'Responsive' profile) but has no URL, so it cannot be linked to or bookmarked. |
| CUSTOM002 | info | MyFirstModule.MyFirstLogic | Microflow 'MyFirstLogic' should start with a standard prefix (ACT_, SUB_, DS_, VAL_, SCH_, IVK_, OCH_) |
| QUAL002 | info | MyFirstModule.Home_Web | Page 'Home_Web' has no documentation. |
| QUAL002 | info | MyFirstModule.App_Default | Layout 'App_Default' has no documentation. |
| QUAL002 | info | MyFirstModule.Images | Image collection 'Images' has no documentation. |
| QUAL002 | info | MyFirstModule | Module 'MyFirstModule' has no documentation. |
| QUAL004 | info | MyFirstModule.MyFirstLogic | Microflow 'MyFirstLogic' is not called from anywhere. |

