/* NodeJS script that minifies files stored in platforms/ after cordova prepare, and for every added platform
   It minifies all js, css and html files that will be compiled to build apk or aab file.
   Files are processed in parallel for every platform, to improve performance.
*/

// node/npm includes
const fs = require('fs')
const path = require('path')

// minification tools
const { minify: minifyJS } = require('terser')
const uglifycss = require('uglifycss')
const { minify: minifyHTML } = require('html-minifier-terser')

const twoSpaces = '  '

module.exports = async function (context) {
  // do not minify in debug mode
  if (context.opts.options.debug) {
    return
  }

  console.log(`${context.hook} : ${path.relative(context.opts.projectRoot, context.scriptLocation)}`)

  const platforms = context.opts.platforms.map((name, i) => ({ name, path: context.opts.paths[i] }))

  await Promise.all(platforms.map(async (platform) => {
    console.log(`${twoSpaces}Minifying html/css/js files for ${platform.name} at ${path.relative(context.opts.projectRoot, platform.path)}`)
    await Promise.all([
      processJSFiles(platform),
      processCSSFiles(platform),
      processHTMLFiles(platform)
    ])
    console.log(`${twoSpaces + twoSpaces}All files minified successfully for ${platform.name}`)
  }))

  console.log(`${twoSpaces}All files for all platforms have been minified successfully`)
}

// returns the full paths of all files inside dir (recursively) for which filter(fileName) is true
function listFiles (dir, filter) {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(dirent => dirent.isFile() && filter(dirent.name))
    .map(dirent => path.join(dirent.parentPath, dirent.name))
}

async function minifyFilesInPlace (platform, files, minifier) {
  await Promise.all(files.map(async (filename) => {
    const relativeName = path.relative(platform.path, filename)
    const code = fs.readFileSync(filename, 'utf8')
    let result
    try {
      result = await minifier(code)
    } catch (err) {
      throw Error(`Error minifying file ${relativeName}: ${err.message}`)
    }
    // an empty string is a valid result, e.g. for a file with only comments
    if (typeof result !== 'string') {
      throw Error(`Error minifying file ${relativeName}: no result`)
    }
    fs.writeFileSync(filename, result, 'utf8')
    console.log(`${twoSpaces + twoSpaces}${platform.name}:${relativeName}`)
  }))
}

function processJSFiles (platform) {
  const files = listFiles(path.join(platform.path, 'js'),
    (name) => name.endsWith('.js') && !name.endsWith('.min.js'))

  return minifyFilesInPlace(platform, files, async (code) => (await minifyJS(code)).code)
}

function processCSSFiles (platform) {
  const files = listFiles(path.join(platform.path, 'css'),
    (name) => name.endsWith('.css') && !name.endsWith('.min.css'))

  return minifyFilesInPlace(platform, files, (code) => uglifycss.processString(code))
}

function processHTMLFiles (platform) {
  const files = listFiles(platform.path, (name) => name.endsWith('.html'))

  return minifyFilesInPlace(platform, files, (code) => minifyHTML(code, {
    ignoreCustomFragments: [
      /<%[\s\S]*?%>/, // ignore default fragments
      /<\?[\s\S]*?\?>/
    ],
    collapseWhitespace: true, // collapse white space that contributes to text nodes in a document tree
    removeComments: true, // strip HTML comments
    removeOptionalTags: true, // remove optional tags http://perfectionkills.com/experimenting-with-html-minifier/#remove_optional_tags
    caseSensitive: true, // treat attributes in case sensitive manner (useful for custom HTML tags)
    minifyCSS: false, // CSS files are minified separately
    minifyJS: false // JS files are minified separately
  }))
}
