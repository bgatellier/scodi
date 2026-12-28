# Description

_Scodi CLI_ is the control package of _Scodi_. It allows every other package to work together, and is able to control the _Scodi API_ and the _analysis_ packages.

Note that you must install an _analysis_ package too, to have a minimum viable installation of _Scodi_.

Read more about [the description and design of _Scodi_](https://github.com/bgatellier/scodi#readme).

# Usage

## Standalone

1. Install the package

    ```bash
    npm install @scodi/cli
    ```

2. Displays the list of commands you can use, regarding your installed packages

    ```bash
    npx scodi --help
    ```

  The list of available commands change each time you install an _analysis_ package or _Scodi API_.
