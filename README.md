# PocketPort

[Visit PocketPort](https://pocketport.justloofy.dev/) · [Download a release](https://github.com/whimsyman/pocketport-web/releases)

PocketPort signs, installs and refreshes your iPhone apps from a computer. Open **Guide** on the site for setup instructions. **All downloads** lets you choose a different platform or get PocketRelay for iPhone.

The optional browser USB check opens and releases a device you select. It never sends device details to a server. A missing WebUSB connection can simply mean that the operating system is already handling USB. Use the desktop companion for pairing, signing and installation.

## About this repository

This repository hosts the static website and publishes application binaries through GitHub Releases. The desktop and iPhone source code is private. Never submit passwords, Apple Account details, signing files, USB pairing records or device identifiers to this repository.

To preview the site, serve this directory on localhost using a static HTTP server. No build step is needed. The page starts with the published release catalog in `release.json`. It can fall back to GitHub's latest-release API. Windows x64 users get PocketPort-Setup.exe by default. The portable app and MSI are under All downloads. Only recognized filenames are linked.

The included typefaces are [Pixelify Sans](assets/Pixelify-LICENSE.txt) and [Nunito](assets/Nunito-LICENSE.txt). PocketPort is an independent project and is unaffiliated with Apple.
