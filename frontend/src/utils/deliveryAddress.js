const ADDRESS_KEY_PREFIX = "yummyDeliveryAddress:";

export function getDeliveryAddress(userId) {
  if (!userId) return "";
  return localStorage.getItem(`${ADDRESS_KEY_PREFIX}${userId}`) || "";
}

export function saveDeliveryAddress(userId, address) {
  if (!userId) return;
  localStorage.setItem(`${ADDRESS_KEY_PREFIX}${userId}`, address);
}
