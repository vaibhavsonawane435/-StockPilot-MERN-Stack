# Verification record

## Automated checks

The following commands were executed on Windows with Node.js 22.17.0 and a local MongoDB 8.2.2 binary.

| Test case                        | Expected result                                                | Actual result |
| -------------------------------- | -------------------------------------------------------------- | ------------- |
| Registration and duplicate email | Hash password, hide hash, reject duplicate                     | Passed        |
| Login and protected routes       | Valid login succeeds, invalid credentials and missing JWT fail | Passed        |
| Product creation and validation  | Reject negative stock and duplicate SKU                        | Passed        |
| Product update                   | Update metadata without changing stock                         | Passed        |
| Stock in, out, adjustment        | Record before/after quantities and reject negative stock       | Passed        |
| Dashboard and reports            | Calculate totals from stored records                           | Passed        |
| Product and category deletion    | Require zero stock and empty category, retain history          | Passed        |
| Registration code                | Reject missing code when configured                            | Passed        |
| Concurrent stock removal         | Only one competing removal succeeds                            | Passed        |
| Login form validation            | Show field errors before submission                            | Passed        |
| Product form validation          | Require name, SKU, and category                                | Passed        |
| Dashboard states                 | Render returned values, empty states, and retry on error       | Passed        |
| Stock product selection          | Display preselected product after loading                      | Passed        |

`npm test` passed 9 backend tests and 5 frontend tests. `npm run lint` and `npm run build` passed. The Jest VM modules experimental warning is expected with this setup.

`npm run smoke -w server` also passed against the actual server process, covering startup, authentication, catalog creation, stock removal, history, and valuation. `npm audit --omit=dev` reported zero vulnerabilities.

## Manual review

Using the isolated review workspace in Brave, I signed in, inspected the live overview and charts, opened the catalog and product form, viewed product details, and navigated to stock control. The selected product initially appeared blank in the select while its stock preview was visible. I fixed the select binding and verified the selected product appeared in the browser. Stock write and deletion behavior were verified through API integration tests.

## Bugs and fixes

- The initial frontend test matched both a select placeholder and an error message. The assertion now targets the error element.
- The first sandboxed MongoDB test run could not bind local ports. Running the suite with approved local-port access passed.
- The client stock selector did not display its asynchronously loaded selection. It now uses the form value and has a regression test.
- The initial dependency set produced security advisories for application packages. Updated versions removed the high and critical advisories from the installed dependency tree.
- Mongoose deprecated the `new` option. Update operations now use `returnDocument: 'after'`.

## Known limitations

- Tests use a disposable single-node replica set. Atlas, Docker Compose, Render, and Vercel deployments have not been tested in this environment.
- The full npm audit reported moderate advisories in Jest-related development dependencies after a compatible audit fix. Review these before release and update when upstream fixes are available.
- Browser review covered the primary screens at tablet width. Full mobile, accessibility, and cross-browser audits remain outstanding.
- A sandboxed npm install initially failed DNS resolution. The approved install succeeded.
