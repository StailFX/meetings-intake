import app, { mount } from './entry'
const root = document.getElementById('app')
if (root) void mount(app.default, root)
