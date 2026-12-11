/* Copies files from npm packages into www/ before cordova prepare, as defined in npmFilesToImport.json:
   { "<npm package>": { "from": "<path inside the package>", "to": "<path inside www/>" } }
   or an array of { from, to } objects to copy more than one file or directory from the same package.
   Paths may be strings or arrays of path segments.

   The package directory is taken from node_modules/ directly instead of require.resolve(),
   since packages with an "exports" map (ex: jquery 4) do not expose their package.json */

const fs = require('fs')
const fse = require('fs-extra')
const path = require('path')

const twoSpaces = '  '

module.exports = function (context) {
  const projectRoot = context.opts.projectRoot
  console.log(`${context.hook} : ${path.relative(projectRoot, context.scriptLocation)}`)

  const configFile = path.join(projectRoot, 'npmFilesToImport.json')
  const npmFilesToImport = JSON.parse(fs.readFileSync(configFile, 'utf8'))

  const toPath = (p) => Array.isArray(p) ? path.join(...p) : p

  for (const [npmPackage, entries] of Object.entries(npmFilesToImport)) {
    const packageDir = path.join(projectRoot, 'node_modules', npmPackage)
    if (!fs.existsSync(path.join(packageDir, 'package.json'))) {
      throw Error(`npm package ${npmPackage} listed in npmFilesToImport.json is not installed, run npm install`)
    }

    for (const { from, to } of [].concat(entries)) {
      if (!from || !to) {
        throw Error(`Invalid entry for ${npmPackage} in npmFilesToImport.json, "from" and "to" are required`)
      }
      const origin = path.join(packageDir, toPath(from))
      const dest = path.join(projectRoot, 'www', toPath(to))
      fse.copySync(origin, dest)
      console.log(`${twoSpaces}${npmPackage}: ${path.relative(projectRoot, origin)} -> ${path.relative(projectRoot, dest)}`)
    }
  }
}
