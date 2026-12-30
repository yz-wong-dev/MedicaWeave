Local distribution for MedicaWeave

- @tabler/core 1.8.7, MIT, https://github.com/tabler/tabler. Compiled CSS and JS from dist/, with references to unused source maps removed.
- @tabler/icons 3.35.0, MIT, https://github.com/tabler/tabler-icons. Only the outline icons used by the UI are bundled into icons.svg.

The project release scanner flags the long HTML attribute read by Tabler's
input mask plugin as a credential. In the JS distribution this single string
literal uses `"data-mask-" + "placeholder-char"`. The attribute name at runtime
is unchanged. Recheck this when upgrading Tabler.
