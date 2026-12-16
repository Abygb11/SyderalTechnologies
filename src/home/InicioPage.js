export class InicioPage {
  constructor(root, routeController) {
    this.root = root
    this.routeController = routeController
  }

  mount() {
    const startLink = this.root.querySelector('[data-start-plan]')
    if (!startLink) {
      throw new Error('No se encontró el enlace de inicio del plan.')
    }

    startLink.addEventListener('click', (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      event.preventDefault()
      this.root.classList.add('is-opening')
      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches
      this.routeController.navigate(startLink.href, reducedMotion ? 0 : 520)
    })
  }
}
