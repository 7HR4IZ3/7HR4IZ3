import Plugin from "./plugin.js";

const eventsKey = Symbol("events");
export default class EventEmitter extends Plugin {
  constructor() {
    super();
    this[eventsKey] = {};
  }
  on(events, listener) {
    if (typeof listener === "function") {
      for (let event of events.split(",")) {
        event = event.trim();
        if (this[eventsKey][event] === undefined) {
          this[eventsKey][event] = [];
        }
        this[eventsKey][event].push(listener);
      }
    } else {
      throw new Error(
        " The listener argument must be of type Function. Received type undefined"
      );
    }
    return this;
  }
  // Adds a one time listener to the event. This listener is invoked only the next time the event is fired, after which it is removed.
  once(events, listener) {
    this.on(events, (...args) => {
      listener(...args);
      this.off(events);
    });
    // Returns emitter, so calls can be chained.
    return this;
  }
  // Execute each of the listeners in order with the supplied arguments. Returns true if the event had listeners, false otherwise.
  // emit
  emit(event, ...args) {
    return new Promise(async (resolve, reject) => {
      let events = [];
      for (let item in this[eventsKey]) {
        if (item.indexOf("*") !== -1) {
          if (new RegExp(item.replace("*", "(.*)")).test(event)) {
            events.push(...this[eventsKey][item]);
          }
        } else {
          if (item === event) {
            events.push(...this[eventsKey][item]);
          }
        }
      }
      let ev = {
        type: "VvebEvent",
        name: event,
        args: args
      };

      try {
        for (let item of events) {
          if (typeof item === "function") {
            await item(ev, ...args);
          } else if (item && item.listener) {
            await item.listener(ev, ...args);
          }
        }
        if (this[eventsKey][event]?.length) {
          resolve(true);
        }
        resolve(false);
      } catch (err) {
        reject(err);
      }
    });
  }
  //Removes a listener from the listener array for the specified
  off(event, listener) {
    let eventArray = new Array(...(this[eventsKey][event] || []));
    this[eventsKey][event] = [];
    eventArray.forEach((item, i) => {
      if (item !== listener) {
        this[eventsKey][event].push(item);
      }
    });
    return this;
  }
}