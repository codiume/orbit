# 🚀 Orbit

<p align="center">
  <img src="assets/banner.png" alt="Astro logo">
  <br/><br/>
  Orbit is a collection of useful components for the
  <a href="https://astro.build">Astro</a> ecosystem.
  <br/><br/>
</p>

[![github actions][github-actions-badge]][github-actions]
[![typescript][typescript-badge]][typescript]
[![makepr][makepr-badge]][makepr]
[![Built with Astro][astro-badge]][astro]

## Packages

| Package                                         | Release notes                                                                                             | Description                                                                                          | Downloads                                                    |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| [astro-seo-schema](packages/astro-seo-schema)   | [![version](https://img.shields.io/npm/v/astro-seo-schema.svg)](packages/astro-seo-schema/CHANGELOG.md)   | Easily insert valid Schema.org JSON-LD in your Astro apps.                                           | [![downloads][downloads-badge-seo-schema]][npm-seo-schema]   |
| [astro-purgecss](packages/astro-purgecss)       | [![version](https://img.shields.io/npm/v/astro-purgecss.svg)](packages/astro-purgecss/CHANGELOG.md)       | Remove unused CSS rules from your final astro bundle.                                                | [![downloads][downloads-badge-purgecss]][npm-purgecss]       |
| [astro-seo-meta](packages/astro-seo-meta)       | [![version](https://img.shields.io/npm/v/astro-seo-meta.svg)](packages/astro-seo-meta/CHANGELOG.md)       | Easily insert Seo meta tags in your Astro apps                                                       | [![downloads][downloads-badge-seo-meta]][npm-seo-meta]       |
| [astro-useragent](packages/astro-useragent)     | [![version](https://img.shields.io/npm/v/astro-useragent.svg)](packages/astro-useragent/CHANGELOG.md)     | Parse browser user-agent strings for Astro.                                                          | [![downloads][downloads-badge-useragent]][npm-useragent]     |
| [astro-gtm](packages/astro-gtm)                 | [![version](https://img.shields.io/npm/v/astro-gtm.svg)](packages/astro-gtm/CHANGELOG.md)                 | Integrate Google Tag Manager into your Astro project.                                                | [![downloads][downloads-badge-gtm]][npm-gtm]                 |
| [astro-svg-loaders](packages/astro-svg-loaders) | [![version](https://img.shields.io/npm/v/astro-svg-loaders.svg)](packages/astro-svg-loaders/CHANGELOG.md) | Astro loading icons and small animations built with pure SVG.                                        | [![downloads][downloads-badge-svg-loaders]][npm-svg-loaders] |
| [astro-ui-avatars](packages/astro-ui-avatars)   | [![version](https://img.shields.io/npm/v/astro-ui-avatars.svg)](packages/astro-ui-avatars/CHANGELOG.md)   | Generate customizable user avatars with initials from names.                                         | [![downloads][downloads-badge-ui-avatars]][npm-ui-avatars]   |
| [astro-webhooks](packages/astro-webhooks)       | [![version](https://img.shields.io/npm/v/astro-webhooks.svg)](packages/astro-webhooks/CHANGELOG.md)       | Verify incoming webhooks in Astro endpoints with signature validation, schemas and provider presets. | [![downloads][downloads-badge-webhooks]][npm-webhooks]       |
| [astro-llms-txt](packages/astro-llms-txt)       | [![version](https://img.shields.io/npm/v/astro-llms-txt.svg)](packages/astro-llms-txt/CHANGELOG.md)       | Generate llms.txt, llms-full.txt and Markdown versions of your Astro pages.                          | [![downloads][downloads-badge-llms-txt]][npm-llms-txt]       |
| [astro-seo-robots](packages/astro-seo-robots)   | [![version](https://img.shields.io/npm/v/astro-seo-robots.svg)](packages/astro-seo-robots/CHANGELOG.md)   | Generate a robots.txt for your Astro site, with simple rules for AI crawlers.                        | [![downloads][downloads-badge-seo-robots]][npm-seo-robots]   |

## Versioning

Orbit follows a customized versioning scheme:

- **Major version**: Matches the Astro major version (e.g., `6.x.x` = Astro v6)
- **Minor/Patch versions**: Independent package updates

Major/Breaking changes are only introduced when Astro releases a new major version.

## Support

Having trouble? Get help in the official [Astro Discord](https://astro.build/chat).

## Contributing

Please see [Contributing.md](CONTRIBUTING.md) for details.

## Security

If you discover any security related issues, please email the author instead of using the issue tracker.

## License

Please see the [LICENSE](LICENSE) for more information.

[github-actions]: https://github.com/codiume/orbit/actions/workflows/node.js.yml
[github-actions-badge]: https://github.com/codiume/orbit/actions/workflows/node.js.yml/badge.svg?branch=main
[typescript]: https://npmjs.com/package/astro-seo-schema
[typescript-badge]: https://img.shields.io/npm/types/astro-seo-schema
[makepr]: https://makeapullrequest.com
[makepr-badge]: https://img.shields.io/badge/PRs-welcome-brightgreen.svg
[astro]: https://astro.build
[astro-badge]: https://astro.badg.es/v2/built-with-astro/tiny.svg
[downloads-badge-purgecss]: https://img.shields.io/npm/dt/astro-purgecss
[npm-purgecss]: https://npmjs.com/package/astro-purgecss
[downloads-badge-seo-meta]: https://img.shields.io/npm/dt/astro-seo-meta
[npm-seo-meta]: https://npmjs.com/package/astro-seo-meta
[downloads-badge-seo-schema]: https://img.shields.io/npm/dt/astro-seo-schema
[npm-seo-schema]: https://npmjs.com/package/astro-seo-schema
[downloads-badge-svg-loaders]: https://img.shields.io/npm/dt/astro-svg-loaders
[npm-svg-loaders]: https://npmjs.com/package/astro-svg-loaders
[downloads-badge-useragent]: https://img.shields.io/npm/dt/astro-useragent
[npm-useragent]: https://npmjs.com/package/astro-useragent
[downloads-badge-ui-avatars]: https://img.shields.io/npm/dt/astro-ui-avatars
[npm-ui-avatars]: https://npmjs.com/package/astro-ui-avatars
[downloads-badge-gtm]: https://img.shields.io/npm/dt/astro-gtm
[npm-gtm]: https://npmjs.com/package/astro-gtm
[downloads-badge-webhooks]: https://img.shields.io/npm/dt/astro-webhooks
[npm-webhooks]: https://npmjs.com/package/astro-webhooks
[downloads-badge-llms-txt]: https://img.shields.io/npm/dt/astro-llms-txt
[npm-llms-txt]: https://npmjs.com/package/astro-llms-txt
[downloads-badge-seo-robots]: https://img.shields.io/npm/dt/astro-seo-robots
[npm-seo-robots]: https://npmjs.com/package/astro-seo-robots
