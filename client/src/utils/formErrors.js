// Maps server-side Zod errors ({ field, message }) onto react-hook-form.
// Nested paths like "serviceLocation.pincode" work because RHF accepts dot paths.
export const applyServerErrors = (errors, setError) => {
  if (!Array.isArray(errors)) return false;

  let applied = false;
  errors.forEach((item) => {
    if (!item?.field) return;
    setError(item.field, { type: "server", message: item.message });
    applied = true;
  });

  return applied;
};
