export class RouteController {
  navigate(path, delay = 0) {
    const destination = new URL(path, window.location.href)
    window.setTimeout(() => window.location.assign(destination), delay)
  }
}
