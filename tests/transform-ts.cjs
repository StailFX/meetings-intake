const ts = require('typescript')
exports.process = (source, fileName) => ({
  code: ts.transpileModule(source.replaceAll('import.meta.env', 'process.env'), {
    fileName,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      inlineSourceMap: true,
    },
  }).outputText,
})
