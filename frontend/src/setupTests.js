// Vitest global test setup
import '@testing-library/jest-dom';

// jsdom does not implement IntersectionObserver (used by motion/react useInView).
// Provide a minimal stub so Reveal tests don't throw.
if (typeof IntersectionObserver === 'undefined') {
  class IntersectionObserver {
    constructor(cb) {
      this._cb = cb;
    }
    observe(el) {
      // Fire asynchronously — framer-motion's useInView initialises 'stop'
      // after observe() returns, so a sync call causes a TDZ error.
      setTimeout(() => this._cb([{ isIntersecting: true, target: el }]), 0);
    }
    unobserve() {}
    disconnect() {}
  }
  global.IntersectionObserver = IntersectionObserver;
}

// jsdom does not implement ResizeObserver (used by some motion layout features)
if (typeof ResizeObserver === 'undefined') {
  class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  global.ResizeObserver = ResizeObserver;
}
