/**
 * Apply one inline property and restore the prior declaration if the applied value is still current.
 * @param {CSSStyleDeclaration} style
 * @param {string} property CSS property name.
 */
export function manageInlineStyle(style, property) {
  const read = () => ({
    value: style.getPropertyValue(property),
    priority: style.getPropertyPriority(property),
  });
  /** @type {ReturnType<typeof read> | undefined} */
  let original;
  /** @type {ReturnType<typeof read> | undefined} */
  let applied;

  /** @param {ReturnType<typeof read>} current */
  const stillApplied = (current) => current.value === applied?.value && current.priority === applied?.priority;

  return {
    /** @param {string} value */
    set(value) {
      const current = read();
      if (current.value === value) return;
      if (!stillApplied(current)) original = current;
      style.setProperty(property, value, current.priority);
      applied = read();
    },
    restore() {
      if (original && stillApplied(read())) style.setProperty(property, original.value, original.priority);
      original = undefined;
      applied = undefined;
    },
  };
}
