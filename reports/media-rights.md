# Image rights review

DesignCore distinguishes the **original file**, the **project’s mark** and the **image selected for this edition**. A license for code or a set of icons can leave separate rights in the brand, artwork and website design. The review concerns identification in an independent web directory. It cannot provide blanket clearance for a public repository, advertising, resale or a different jurisdiction.

## What changed

The [inventory](media-rights.csv) has two rows for each of 323 records. The [original sources](media.json) cover 320 logo uses and 323 preview uses. The [three remaining logo gaps](remaining-logos.md) use initials. Counts refer to uses, so a shared file can appear on several rows.

| Original file assessment | Before | Now |
| --- | ---: | ---: |
| Conditional use under stated terms | 47 | 58 |
| Seek permission before use | 40 | 75 |
| Restriction identified | 15 | 17 |
| No sufficient evidence | 541 | 493 |
| No original supplied | 3 | 3 |

The second pass screened entry pages for policy links and followed promising leads through brand kits, source repositories, license files and provider terms. Of 323 entry-page checks, 307 returned a successful HTTP status. The automated search found candidate policy text for 75 projects. These are discovery counts. Some pages were unavailable, some terms address a different asset, and many sources lack a clear grant. Of the original 541 unresolved uses, 11 moved to conditional, 35 to permission and 2 to restricted. The others remain unresolved. No direct permissions from rights holders were obtained.

For each row, compare `previousStatus` and `status` for the archived file. Inspect `policy` and `review` for the evidence. Read `publicBuild`, `publicFile`, `publicOrigin` and `publicTerms` separately. A replacement has its own source and terms. It does not change the status of the original.

## Public edition

| Selected media | Existing | Replacement | Original DesignCore example | Total uses |
| --- | ---: | ---: | ---: | ---: |
| Logos | 12 | 41 | 0 | 53 |
| Previews | 6 | 13 | 22 | 41 |

The 94 uses correspond to 77 distinct files. MDN references share one icon and two Framer entries share one mark. The remaining records use initials or original title graphics. The [manifest](public-media.json) contains the file digest, origin, credit, modifications and terms for each selected use. The [credits](../public/credits.txt) and [notices](../public/licenses/) ship with the website.

- [W3C allows site screenshots under conditions](https://www.w3.org/copyright/intellectual-rights/). The three captures identify specifications or guidance. They imply no endorsement and cannot substitute for standalone W3C logos.
- [Mozilla’s trademark policy](https://www.mozilla.org/en-US/foundation/trademarks/policy/) allows accurate visual references to Mozilla-hosted material under its guidelines. The site uses an unchanged favicon with attribution. [MDN content licensing](https://developer.mozilla.org/en-US/docs/MDN/Writing_guidelines/Attrib_copyright_license) excludes site branding. The browser examples are original illustrations.
- [Framer](https://www.framer.com/legal/trademark-guidelines) and [Wikimedia Commons](https://foundation.wikimedia.org/wiki/Trademark_Policy) marks link directly to their official destinations. Keep the notices visible. Preserve license and attribution details on adapted Creative Commons files.
- [Devicon](https://devicon.dev/), [Tabler](https://github.com/tabler/tabler-icons/blob/main/LICENSE) and [Font Awesome](https://fontawesome.com/license/free) supply artwork under their own terms. Brand owners retain separate rights. The directory uses those graphics for identification only. Recheck each mark before redistributing source files, monetizing the directory or changing the context.
- A public sharing card, a favicon URL or a project’s open source status alone provides insufficient evidence. [Aceternity](https://ui.aceternity.com/terms), [Strapi](https://strapi.io/terms-of-use) and [Fonts In Use](https://fontsinuse.com/terms-and-conditions-of-use/) illustrate why copying site content needs a separate review.

## Reproduce the review

1. Inspect [logo guidance](brand-guidance.json), [preview guidance](preview-guidance.json) and the [first](review-a.json), [second](review-b.json), [third](review-c.json) and [supplemental](review-extra.json) follow-ups. The audit preserves earlier restrictions.
2. Run `npm run media:audit` to regenerate the inventory and credits from recorded evidence. This command works offline. It cannot detect later changes to external terms.
3. Run `npm test` and `npm run build`. The build stages selected images only and checks SHA-256 against the manifest. A digest identifies the reviewed bytes. Permission still depends on the evidence.
4. To withdraw an image, remove its field from the manifest, set the corresponding catalog field to `null`, remove any unreferenced file from the source tree and refresh documentation screenshots if needed. Regenerate the audit and rebuild. Keep required notices for shared files.
