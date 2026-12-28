# Changelog

## [0.3.0](https://github.com/MasRama/venra/compare/v0.2.0...v0.3.0) (2026-12-28)


### Features

* a field directive in views writes the name, label and place for errors of an input ([#33](https://github.com/MasRama/venra/issues/33)) ([2eb73aa](https://github.com/MasRama/venra/commit/2eb73aa59e74896d666b463060a8c93bf750257e))
* answers in pieces, text fields next to files, and API keys ([#22](https://github.com/MasRama/venra/issues/22)) ([f610db1](https://github.com/MasRama/venra/commit/f610db1aab0d84aa047c745913d547faced907c9))
* ask other services from a job with venra.call_service ([#29](https://github.com/MasRama/venra/issues/29)) ([371b9fa](https://github.com/MasRama/venra/commit/371b9faa651c7435684d5d467494c94a7d67ff40))
* **cli:** pages for users and roles with venra make accounts ([#25](https://github.com/MasRama/venra/issues/25)) ([4d45e30](https://github.com/MasRama/venra/commit/4d45e303b1eed7a88bdd697a20afed1af2a6542d))
* fields that point at items of other features ([#27](https://github.com/MasRama/venra/issues/27)) ([38dd67c](https://github.com/MasRama/venra/commit/38dd67cac7371ad4b4e416084fbe4dddfe95f9d3))
* find misspelled fields, parts, topics and routes in a page ([#32](https://github.com/MasRama/venra/issues/32)) ([846052c](https://github.com/MasRama/venra/commit/846052cb9b69df59e87ac692a546c516520490ff))
* image fields, and photos stored the way up they were taken ([#30](https://github.com/MasRama/venra/issues/30)) ([11a1f63](https://github.com/MasRama/venra/commit/11a1f63685f0c8253b03737afaa7c95c76742a42))
* plain HTML forms, a sign-in page of your own, and sign-in through another service ([#21](https://github.com/MasRama/venra/issues/21)) ([e3534b8](https://github.com/MasRama/venra/commit/e3534b8bef7c5198eae8d5fcb6faa6e0bbbfd5b3))
* public addresses, headers of your own and APIs with their own keys ([#19](https://github.com/MasRama/venra/issues/19)) ([62a68a2](https://github.com/MasRama/venra/commit/62a68a2e001e8037c364412be1017f5b69133d1b))
* remember a sign-in for 30 days only when asked ([#24](https://github.com/MasRama/venra/issues/24)) ([c06171d](https://github.com/MasRama/venra/commit/c06171d38b970104f4cd2dbc5d3a0599549fc0a4))


### Bug Fixes

* leave out fields of a disabled group when a form is sent ([#26](https://github.com/MasRama/venra/issues/26)) ([2070b59](https://github.com/MasRama/venra/commit/2070b5966a11717cb6772b4519aea5116687f112))
* let only administrators delete an administrator ([#31](https://github.com/MasRama/venra/issues/31)) ([f68d477](https://github.com/MasRama/venra/commit/f68d477e6e9ff69e2f98667a14422f6b5467fcea))
* let rate limits forget addresses in time ([#23](https://github.com/MasRama/venra/issues/23)) ([51201f8](https://github.com/MasRama/venra/commit/51201f8f029ff5126a6bef3bcdd420955e8e17d7))

## [0.2.0](https://github.com/MasRama/venra/compare/v0.1.0...v0.2.0) (2026-12-26)


### ⚠ BREAKING CHANGES

* move the view language into its own package ([#13](https://github.com/MasRama/venra/issues/13))

### Features

* features with fields of your own, and instructions for coding agents ([#15](https://github.com/MasRama/venra/issues/15)) ([5d076c9](https://github.com/MasRama/venra/commit/5d076c9c4311ee892be52ad33e8fc14e7f824365))
* jobs, mail and links for forgotten passwords ([#17](https://github.com/MasRama/venra/issues/17)) ([fbf0e25](https://github.com/MasRama/venra/commit/fbf0e25f8992e9b400d3b4341a82ea954b946373))
* lists, conditions, computed values and functions in the browser ([#14](https://github.com/MasRama/venra/issues/14)) ([cdd51ef](https://github.com/MasRama/venra/commit/cdd51ef76bd774892299b784985db6ca5bedad55))
* move the view language into its own package ([#13](https://github.com/MasRama/venra/issues/13)) ([1a97191](https://github.com/MasRama/venra/commit/1a97191122dac55fb054b3f15e54ce6d738722d1))
* slots, cases, optional attributes and tag checks in views ([#8](https://github.com/MasRama/venra/issues/8)) ([bb3026b](https://github.com/MasRama/venra/commit/bb3026be73a7961222b2bf9c2befeaaf82098fc9))
* states in views, checked by the compiler ([#12](https://github.com/MasRama/venra/issues/12)) ([4c96bb2](https://github.com/MasRama/venra/commit/4c96bb226bcb0c752a0358a4a4a4aa1977ae7731))
* update pages in place and search without a page load ([#11](https://github.com/MasRama/venra/issues/11)) ([d2f0e76](https://github.com/MasRama/venra/commit/d2f0e769e5c45d5dc8b41b510f7521635aa25c7e))
* VS Code extension for .venra views ([#10](https://github.com/MasRama/venra/issues/10)) ([9803072](https://github.com/MasRama/venra/commit/98030725e238132985e604da3e2df105c2d7bfaa))
* write the example application in .venra and merge live forms ([#9](https://github.com/MasRama/venra/issues/9)) ([78b3655](https://github.com/MasRama/venra/commit/78b365566b329fc0c162a522eff0c8999a24dc76))


### Bug Fixes

* attach the venra command to a release ([#6](https://github.com/MasRama/venra/issues/6)) ([ec6278e](https://github.com/MasRama/venra/commit/ec6278edbe66e3d113ae2d9b8059a5ef7f7ca088))
* show changed web files at once after a release ([#16](https://github.com/MasRama/venra/issues/16)) ([2b5c98d](https://github.com/MasRama/venra/commit/2b5c98de673df6fce01d6be1108913849f69cc11))


### Performance Improvements

* answer signed-in pages about four times as fast ([#18](https://github.com/MasRama/venra/issues/18)) ([9415234](https://github.com/MasRama/venra/commit/9415234d5d4ae8d4a12dcdf8f6e36bfd130886fa))

## 0.1.0 (2026-12-26)


### Features

* **app:** example application with users, activity and avatars ([df9cfe0](https://github.com/MasRama/venra/commit/df9cfe0bd22837ac69fa446efcaebb4a439170c3))
* **app:** new logo and a black, white and red palette ([#4](https://github.com/MasRama/venra/issues/4)) ([27ff263](https://github.com/MasRama/venra/commit/27ff263ecee29a3d941477e89fc300153edb05a4))
* **app:** Vue frontend for the example application ([9c7c869](https://github.com/MasRama/venra/commit/9c7c869b09f1a45f3d54084b0db72e532b1acef3))
* **cli:** start applications and features with the venra command ([4781248](https://github.com/MasRama/venra/commit/478124830ec0e7a886877f0bb01d5bf1918b7744))
* **framework:** accounts, roles, live updates and migrations for Blood ([5e3c9a1](https://github.com/MasRama/venra/commit/5e3c9a1c1ef405af7bee2f9598a2919b06e9e057))
* views in .venra files, so an application needs no Node ([#5](https://github.com/MasRama/venra/issues/5)) ([83ef598](https://github.com/MasRama/venra/commit/83ef5987e9e1bfec3696b1cda60b6e22e6854948))


### Bug Fixes

* fetch packages first, so a fresh clone builds ([#3](https://github.com/MasRama/venra/issues/3)) ([5a42c12](https://github.com/MasRama/venra/commit/5a42c12efcb7372f40611a6d559c54a6eba9b6d9))
