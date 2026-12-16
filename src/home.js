import { InicioPage } from './home/InicioPage.js'
import { RouteController } from './navigation/RouteController.js'

const root = document.querySelector('[data-inicio-page]')
if (root) {
  new InicioPage(root, new RouteController()).mount()
}
