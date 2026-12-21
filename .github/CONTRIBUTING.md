# Contributing to DesignCore

For copyright, trademark, content removal or privacy requests, [contact the maintainer privately](../README.md#content-removal-and-privacy). Keep personal data and evidence out of public issues, commits and pull requests.

To suggest a resource, open an issue with its official URL, a concrete use case and the category where you would expect to find it. For a correction, include the resource ID and a link that supports the change.

## Send a pull request

1. Fork the repository, create a branch and install dependencies with Node.js 24 and `npm ci`.
2. Follow the [catalog guide](../public/contributing.txt). Use `null` for artwork unless you can document permission to publish the file both on the website and in the public repository.
3. If you change the catalog or artwork, run `npm run media:audit`. Review the [credits](../public/credits.txt) and [media inventory](../reports/media-rights.csv) before including the changes.
4. Run the checks below with Google Chrome installed. Include your sources and describe how you tested your change. For layout changes, attach a screenshot at desktop and mobile widths.

```sh
npm test
npm run build
npm run check:release
npm run test:browser
```

Original code uses the [MIT license](../LICENSE). Keep third-party notices and [image conditions](../reports/media-rights.md) with the assets they cover.

Before publishing an independent fork, update the operator and contact details in the policy pages, documentation and browser tests. Review the privacy policy against your own hosting, logging and email retention practices.
