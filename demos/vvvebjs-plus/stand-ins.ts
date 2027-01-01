/** The importmap of the project's index.html. */
export default Object.fromEntries(["plugin", "utils", "inputs", "component", "components/html"].map((name) => [`vvveb/${name}.js`, `project/${name}.js`]));
