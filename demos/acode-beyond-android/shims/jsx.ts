/** Acode's JSX makes real elements, so the bundler's JSX calls come here and not to React. */
import tag from "./html-tag-js";
export const jsx = (type: any, { children, ...props }: any) => tag(type, props, ...(children === undefined ? [] : [children])); export const jsxs = jsx, jsxDEV = jsx, Fragment = ({ children }: any) => children;
