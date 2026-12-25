# Linux permissions and command-line cheat sheets

Static learning pages for Linux file permissions and everyday text-processing commands. The interface is in Ukrainian. This is an educational utility, not a production tool: everything runs in the browser, nothing on your system is read or changed, and the pages only show commands for you to run yourself.

**Live site:** https://ximer8.github.io/linux-permissions/

| Page | Contents |
| --- | --- |
| [`permissions.html`](permissions.html) | Interactive `chmod` calculator: what each character of `-rw-r--r--` means, a checkbox builder, an octal converter, common modes and a cheat sheet |
| [`text-tools.html`](text-tools.html) | `grep`, `sed`, `awk`, `cut`, `sort`, `uniq` and `tr`: a playground on sample log lines, a regex tester, a pipeline composer and ready-made recipes |
| [`vim.html`](vim.html) | Vim modes, navigation, editing, search and macros |
| [`index.html`](index.html) | Start page linking to the three pages above |

## What the permission calculator covers

- The ten-character mode string printed by `ls -l`: the file type, then read, write and execute for the owner, the group and everyone else.
- What each bit means for files and for directories. For example, deleting a file depends on write and execute permission on the directory, not on the file itself, and running a script needs read as well as execute permission.
- Converting between symbolic and octal notation, and typical modes: 600 for files with secrets, 644 and 755 for public files and programs, why 777 is unsafe, and why `ssh` refuses a private key that the group or others can access.

Only the nine basic permission bits are modelled. Special bits (setuid, setgid and sticky, as in 4755 or 1777), ACLs, `umask` and ownership are out of scope.

## Run locally

There is no build step and nothing to install. Clone the repository and open `index.html` in a browser, or serve the folder:

```bash
git clone https://github.com/Ximer8/linux-permissions.git
cd linux-permissions
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open http://127.0.0.1:8000/. The pages load fonts from Google Fonts and fall back to local fonts when offline; they make no other network requests.

## How the calculation works

Each class (owner, group, others) is one octal digit: read = 4, write = 2, execute = 1, added together. `rw-` is 4 + 2 = 6 and `r--` is 4, so `-rw-r--r--` is `chmod 644`.

The conversion functions are in [`permissions-core.js`](permissions-core.js), which both the page and the tests load.

## Verify the calculations

Requires Node.js 22 or later; there are no packages to install.

```bash
node --test
```

[`tests/permissions.test.js`](tests/permissions.test.js) checks that:

- for each of the 512 combinations of the nine permission bits, the builder's octal value equals the mode calculated independently from the bit positions;
- each of those 512 modes is applied with `chmod` to a temporary file, and the builder's symbolic and octal output must equal what `stat -c '%A %a'` reports for that file. This test needs Linux `stat` (GNU coreutils or uutils) and is skipped where `stat -c` is not available, for example on macOS;
- the octal converter and the checkbox builder agree for every mode from 000 to 777, and each digit's 4 + 2 + 1 breakdown adds up;
- digits outside 0–7 (`8`, `9`, `-1`, empty input) are clamped to that range;
- loading a mode string such as `drwxr-x---` into the builder gives the same string back, including the file type;
- every row of the examples table has matching symbolic and octal values.

Last local run: 7 of 7 tests passed with Node.js 22.24 and 24.15 on Ubuntu 26.04, using both uutils and GNU `stat`. The workflow in [`.github/workflows/tests.yml`](.github/workflows/tests.yml) runs the same command on Node.js 22 and 24 for every push and pull request.

To check one value by hand on Linux:

```bash
touch demo && chmod 640 demo && stat -c '%A %a' demo   # -rw-r----- 640
rm demo
```

The calculator gives the same result for owner `rw-`, group `r--` and others `---`.

## Limitations

- The text-tools playground imitates the commands in JavaScript on the sample text. Unusual input, such as repeated or leading spaces, can give a different result than the real tools.
- `vim.html` is a reference page and has no automated tests.
- The interface is available in Ukrainian only.

## License

[MIT](LICENSE)
