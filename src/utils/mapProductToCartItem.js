export const mapProductToCartItem = product => {
  const availableQty = product.stock?.availableQuantity ?? 0;
  const isOutOfStock = product.stock?.outOfStock ?? false;

  const MAX_LIMIT_PER_ITEM = 10;

  return {
    id: product.productId,
    name: product.name,
    description: product.description,

    image: product.image || product.images?.[0] || null,

    discountedPrice: Number(product.pricing?.sellingPrice ?? 0),

    weight:
      typeof product.quantity === 'object'
        ? `${product.quantity.value}${product.quantity.unit ?? ''}`
        : `${product.quantity ?? ''}`,

    // ✅ 🔥 CRITICAL FIELDS (used by cartSlice)
    inStock: !isOutOfStock && availableQty > 0,
    maxQty: MAX_LIMIT_PER_ITEM,
    availableQty: availableQty,
    stock: product.stock,
  };
};
