# NativeScript Desktop Starter: HeroUI (React)

A React starter for Windows, Linux, iOS and Android with
[HeroUI v3](https://heroui.com) components and theme. React renders
through [`@nativescript-community/react`](https://github.com/nativescript-community/react)
and [DOMiNATIVE](https://github.com/SudoMaker/DOMiNATIVE), so you write
ordinary JSX (`<div className="flex gap-4">`). Layout uses
[MasonKit](https://github.com/triniwiz/nativescript-mason) (Flexbox, CSS Grid
and HTML-style elements), and styling uses Tailwind CSS v4.

## Prerequisites

> NativeScript for Windows and Linux is in alpha. Expect rough edges.

To run on Windows you need the following. `npx ns doctor windows` checks them.

| Requirement | Notes |
| --- | --- |
| Windows 10 1809 (build 17763) or later | The app targets `net10.0-windows10.0.26100.0`, with a minimum of `10.0.17763.0`. |
| [Node.js](https://nodejs.org) LTS | Provides `npm` and `npx`. |
| [.NET 10 SDK](https://dotnet.microsoft.com/download) | The build runs `dotnet build`. Check it with `dotnet --version`. |
| Developer Mode | Settings → Privacy & security → For developers. Windows needs it to install and launch the unsigned debug build. |

To run on Linux you need the following.

| Requirement | Notes |
| --- | --- |
| x64 or arm64 Linux with glibc 2.28 or later | The runtime ships x64 and arm64 binaries. GTK 4 sets the practical minimum: Ubuntu 22.04, Debian 12, Fedora 34, RHEL 9 and later. |
| GTK 4 | The app's UI is GTK 4 (GTK 3 isn't supported): `libgtk-4-1` on Debian and Ubuntu, `gtk4` on Fedora, RHEL and Arch. |
| [Node.js](https://nodejs.org) LTS | Provides `npm` and `npx`. |

For iOS and Android, follow the [NativeScript environment setup](https://docs.nativescript.org/setup/).

You don't need to install the NativeScript CLI globally. It's a dev dependency, and the npm scripts run it.

## Getting started

```bash
git clone https://github.com/triniwiz/nativescript-desktop-starter-template-heroui my-app
cd my-app
npm install
npm run windows   # or: npm run linux / npm run ios / npm run android
```

`npm run windows` (or `npm run linux`) builds the app, installs and launches it, then rebuilds and
restarts it as you save. `npm run clean` removes the build output, and
`npm run typecheck` runs TypeScript.

Use npm. `package.json` relies on npm `overrides`.

On macOS and Windows, run `npm install --force`. `@nativescript/linux` only
declares support for Linux, so a plain `npm install` stops with `EBADPLATFORM`.

## Project layout

| Path | What it's for |
| --- | --- |
| `src/app.tsx` | App entry. Sets up the DOM, then starts React with the home screen. |
| `src/dom.ts` | Loads React's DOM and registers MasonKit's elements. |
| `src/app.css` | Tailwind, the HeroUI theme, and the `dark:`, `ios:`, `android:`, `windows:`, `linux:`, `phone:` and `tablet:` variants. |
| `src/heroui/` | The HeroUI components, imported as `@heroui/react`. |
| `src/heroui/internal/` | What the components share: press handling, field state, the overlay layer, icons, dates. |
| `src/components/AppShell.tsx` | The app's frame: sidebar, header and the current page. |
| `src/components/chart.tsx` | Bar, line and area charts drawn as SVG. |
| `src/pages/` | Dashboard, Components (every component), Settings and Login. |
| `src/lib/utils.ts` | `cn()`, which merges class names with `clsx` and `tailwind-merge`. |
| `src/lib/theme.ts` | `useTheme()`, to read or override light/dark mode. |
| `src/navigation.tsx` | `navigate(Screen)` and `goBack()`. Each screen is its own React root on a NativeScript `Page`. |
| `types/jsx.d.ts` | JSX typings for what NativeScript adds to React's DOM ones. |
| `postcss-native-colors.mjs` | Adapts HeroUI's dark theme for NativeScript (see [Theming](#theming)). |
| `postcss-masonkit.mjs` | Keeps the Tailwind layout utilities (`flex`, `grid`, `gap-*`, `max-w-*`, `absolute`, ...) and `hover:` styles that NativeScript's Tailwind plugin would otherwise remove. |

## HeroUI

HeroUI itself is built on React Aria and needs `react-dom` and the browser, so
`npm install @heroui/react` installs code that won't run here. `src/heroui/` is
a port of HeroUI v3 to NativeScript, with the same components, compound parts
and props. `tsconfig.json` maps `@heroui/react` to it, so code reads as it
does in HeroUI's docs:

```tsx
import { useState } from 'react';
import { Button, Card, Label, Switch, toast } from '@heroui/react';

export function Settings() {
  const [enabled, setEnabled] = useState(true);
  return (
    <Card>
      <Card.Header>
        <Card.Title>Settings</Card.Title>
      </Card.Header>
      <Card.Content className="gap-4">
        <Switch isSelected={enabled} onChange={setEnabled}>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          <Switch.Content>
            <Label>Notifications</Label>
          </Switch.Content>
        </Switch>
        <Button variant="secondary" size="sm" onPress={() => toast.success('Saved')}>
          Save
        </Button>
      </Card.Content>
    </Card>
  );
}
```

Stateful components take React Aria's props: `isSelected` / `onChange`,
`selectedKeys` / `onSelectionChange` (with a `Set`), `value` / `onChange`,
`isOpen` / `onOpenChange`, `isDisabled`, `isInvalid`, `validate`. Buttons
take `onPress`. Variants use `tailwind-variants`, as HeroUI's do, and
`className` wins over a component's defaults.

Included: Accordion, Alert, AlertDialog, Avatar, Badge, Breadcrumbs, Button,
ButtonGroup, Calendar, Card, Checkbox, CheckboxGroup, Chip, CloseButton,
ComboBox, DateField, DatePicker, Description, Disclosure, DisclosureGroup,
Drawer, Dropdown (with sections and submenus), EmptyState, ErrorMessage,
FieldError, Fieldset, Form, Header, Input, InputGroup, InputOTP, Kbd, Label,
Link, ListBox, Meter, Modal, NumberField, Pagination, Popover, ProgressBar,
ProgressCircle, RadioGroup, ScrollShadow, SearchField, Select, Separator,
Sheet, Skeleton, Slider, Spinner, Surface, Switch, SwitchGroup, Table, Tabs,
TagGroup, TextArea, TextField, Toast, ToggleButton, ToggleButtonGroup, Toolbar
and Tooltip, plus `useOverlayState`.

**Triggers.** As in HeroUI, a Button inside a Modal, Drawer or AlertDialog
opens it, and one inside `Popover.Trigger` or `Dropdown.Trigger` opens the
popover against it. A Button with `slot="close"` closes the overlay it's in.

**Fields on surfaces.** HeroUI's fields keep a white background on a white
Card and stand out by a drop shadow. NativeScript doesn't draw Tailwind's
shadows, so on a Card, Surface, Modal or Popover, fields default to their
`secondary` (gray) variant. Pass `variant="primary"` to keep the white one.

**Dates.** HeroUI's Calendar and DatePicker take `@internationalized/date`
values, which use `Intl` (missing on NativeScript for Windows).
`@heroui/react` exports the same API for these components: `CalendarDate`,
`parseDate('2025-02-03')`, `today(getLocalTimeZone())` and `fromDate(date)`.

**Pages.** The app opens on a shell: `src/components/AppShell.tsx` puts a
sidebar beside a header and the current page, and the sidebar becomes a
Drawer when the window is narrower than 768dp. The pages in `src/pages/` are a
Dashboard (stats, charts, recent sales, a paginated Table), the Components
gallery, Settings (Form, TextField, DatePicker, ComboBox, Select, RadioGroup,
Switch, AlertDialog) and a Login screen with an InputOTP step, which "Sign
out" opens with `navigate()`.

**Charts.** HeroUI has no charts; its docs pair it with Recharts, which needs
the browser's SVG. `src/components/chart.tsx` takes a similar shape, a
`ChartContainer` with a `config` naming each series and its color, and draws
the marks as SVG markup with `@nativescript/canvas-svg`. `BarChart`,
`LineChart` and `AreaChart` show a tooltip when you tap or drag across them;
`ChartLegend` and `ChartTable` sit beside them. The `--chart-1…5` colors are
in `src/app.css`.

**Tooltip** opens on hover where the platform reports it (Windows, and iPad
or Android with a mouse) and on long-press with touch.

**Overlays.** Modals, drawers, popovers and toasts render into a layer that
`<OverlayProvider>` adds over the screen, standing in for the web's portals
and `position: fixed`. `src/app.tsx` wraps the home screen in one, and
`navigate()` wraps every screen it opens, each with a `<Toast.Provider />`.
Call `toast('Saved')` from anywhere. On Android, the back button closes the
topmost overlay.

### Differences from HeroUI on the web

- No keyboard navigation, typeahead or focus rings in collections and menus;
  items are pressed. No drop shadows.
- `DateField` shows the date's segments but doesn't take typing; in a
  `DatePicker`, pressing the field opens the calendar. Month and weekday names
  are English.
- `Skeleton` pulses rather than shimmers, and `ScrollShadow` doesn't fade its
  edges (NativeScript has no CSS masks).
- `Slider` is horizontal only. `Sheet` doesn't swipe or snap.
- Toasts show as a column, not HeroUI's collapsed stack.
- `Form` calls `onSubmit` with an event whose `preventDefault()` does nothing;
  read the values from state, not `FormData`.
- Icons are text glyphs and drawn shapes (✓, ✕, chevrons), not SVG.

### Theming

`src/app.css` holds HeroUI's default theme as HeroUI ships it: `:root` and
`.dark` blocks with `oklch()` colors and `color-mix()` derivations (hover,
soft and field colors). To use a theme from
[HeroUI's theme builder](https://heroui.com/themes), paste it over those two
blocks. NativeScript parses `oklch()` and `color-mix()` itself, and
`postcss-native-colors.mjs` handles what's left at build time:

- `.dark` becomes `.ns-dark`, the class NativeScript puts on the root view.
- `:root` colors mixed from one the dark theme changes (such as
  `--separator-secondary` from `--surface`) are declared again for dark.
- Opacity modifiers on tokens (`bg-accent/20`) become variables, such as
  `--accent-mix-20`, so they follow dark mode too.

Dark mode follows the OS. `useTheme()` reads it and can override it, and the
system bars follow: on iOS through `status-bar-style` on `Page` in
`src/app.css`, on Android through core's edge-to-edge dark-mode handler.

```ts
const { appearance, toggle, setAppearance } = useTheme();
```

### Writing components

- Use MasonKit elements (`<div>`, `<span>`, `<button>`, `<input>`, `<img>`,
  `<scroll>`), and wrap text in a text element (`<span>`, `<p>`, `<label>`).
- `hover:`, `active:`, `focus:` (and `focus-visible:`) and `disabled:` work.
  Leave out `ring-*`, `shadow-*`, `outline-*`, `leading-*`, `tracking-*`,
  `@container`, and `aria-*`, `data-*`, `has-*` and `group-*` variants:
  pass state through React instead, as the components here do.
- Use physical sides (`pl-7`, `rounded-l-3xl`, `border-r`), not logical ones
  (`ps-7`, `rounded-s-3xl`).
- `px` is a physical pixel, so write a 1dp hairline as `h-[1]`, not `h-px`.
  For an arbitrary border width or font size, add a type hint
  (`border-[length:1.5]`, `text-[length:10]`) so `tailwind-merge` doesn't take
  the number for a color.
- Taps don't bubble, and on iOS a parent's tap handler also fires for taps on
  its children. Don't nest two handlers that do different things; see
  `PressResponder` in `src/heroui/internal/context.tsx`, which lets an
  overlay's trigger hand the press to the Button inside it.
- A control you drag inside a scroll view (a slider, a drawing area) takes
  `touch-none` (or `touch-pan-x` / `touch-pan-y`), as on the web, so the scroll
  view leaves the drag to it.
- Disable a view with `isEnabled={false}`. `disabled` isn't a NativeScript
  property.
- Avoid `toLocaleString` and `Intl`: they throw on NativeScript for Windows.

## Tips

- **Events:** NativeScript events don't bubble, and there is no synthetic event
  system. `onClick` listens for a `tap` on that element. Any other `on<Event>`
  prop listens for the NativeScript event of that name. MasonKit's `<input>`
  fires `input` as you type, so `Input` and `TextArea` map `onChange` to it.
- **Navigation:** `navigate(Screen)` pushes a page and `goBack()` pops it.
  A screen unmounts when you navigate back from it, so `useEffect` cleanups
  run then. Inside a screen, `usePage()` returns its `Page`.
- **Responsive layouts:** there are no `sm:` or `md:` breakpoints. Use layouts
  that fit the space they're given, like
  `grid-cols-[repeat(auto-fill,minmax(300,1fr))]` or `flex-wrap` with
  `basis-*`.
- **Units:** unitless values are dp, and `px` means physical pixels.
- **Animations:** Tailwind's `animate-*` utilities compile to nothing with
  `@nativescript/tailwind` 4.1 and earlier, so `animate-pulse` and
  `animate-spin` are redefined in `src/app.css`. Give your own `@keyframes`
  both a `from` (0%) and a `to` (100%) keyframe: core doesn't fill in missing
  ends the way browsers do.
- **Keep** `@import 'tailwindcss/theme'` and `@import 'tailwindcss/utilities'`
  in `src/app.css`, not `@import 'tailwindcss'`. Tailwind's preflight would
  hide every view.

## Known issues

- HMR is off: the npm scripts pass `--no-hmr`, so a save rebuilds the bundle
  and restarts the app. With HMR, `@nativescript/vite` currently serves
  CommonJS packages without their named exports (`react`, `clsx`), and the
  app fails to start.
- Needs MasonKit 1.0.0-beta.116 or later, for `touch-action` and correct
  borders and focus handling.

## Troubleshooting

- **Something's missing from your setup:** `npx ns doctor windows` lists what it can't find and how to fix it.
- **The app builds but won't launch** ("deployment failed"): turn on Developer Mode.
- **A stale or broken build:** run `npm run clean`, then `npm run windows` (or `npm run linux`) again.
  On Android, also uninstall the app: files synced to the device are never
  removed.

## Temporary workarounds

These can be removed once the fixes are released:

- `@nativescript/core` and `@nativescript/vite` are installed from a pkg.pr.new
  build of the `feat/xbox` branch of [NativeScript/NativeScript](https://github.com/NativeScript/NativeScript)
  ([#11730](https://github.com/NativeScript/NativeScript/pull/11730)), which builds on `feat/linux` and `feat/windows`.
- `@nativescript/windows` is pinned to an exact beta, because a caret range
  would pick up newer betas before they're tested with this template.
- `@nativescript/linux` is pinned to an exact alpha.
- `types/dominative.d.ts` declares DOMiNATIVE's exports: version 0.1.4 points
  its `types` at a file it doesn't ship.
- `react-workarounds.mjs` swaps the React renderer's `src/dom.js` for
  `src/react-dom.ts`. The original copies every DOMiNATIVE class onto
  `globalThis`, replacing the runtime's own `Event` and `EventTarget`. It also
  keeps one native listener per event while handlers change: the renderer
  re-binds them on every render, and on iOS that detaches the `touch`
  recognizer mid-drag (sliders and charts only got `down`).
- `postcss-masonkit.mjs` keeps `touch-action` and `:hover` rules, which `@nativescript/tailwind`
  strips even though MasonKit supports them.
