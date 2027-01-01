/** The base class the project's Worker extends. */
export class DurableObject<Env> { constructor(protected ctx: unknown, protected env: Env) {} }
