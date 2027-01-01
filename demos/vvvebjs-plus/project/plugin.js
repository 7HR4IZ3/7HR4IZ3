
export default class Plugin {
    init(builder) {
      this.builder = builder;
      this.initialize && this.initialize();
    }
}
