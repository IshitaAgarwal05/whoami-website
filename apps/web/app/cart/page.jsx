'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '../../context/CartContext';
import '../../styles/Cart.css';

export default function CartPage() {
    const {
        cartItems,
        updateQuantity,
        removeFromCart,
        getCartTotal,
        clearCart,
        addToCart,
        formatPrice,
        handleCheckout,
        appliedPromo,
        applyPromoCode,
        removePromoCode,
        getDiscountAmount,
        pincode,
        setPincode,
        deliveryInfo
    } = useCart();

    const [promoInput, setPromoInput] = useState('');
    const [promoError, setPromoError] = useState('');
    const [isOffersOpen, setIsOffersOpen] = useState(false);
    const [pincodeInput, setPincodeInput] = useState(pincode || '');

    const currentTotal = getCartTotal();
    const discountAmount = getDiscountAmount();
    const subtotal = currentTotal - discountAmount;
    
    // Delivery calculation
    const shippingCharge = deliveryInfo.deliverable ? deliveryInfo.fee : 0;
    const finalTotal = subtotal + (deliveryInfo.deliverable ? shippingCharge : 0);

    const handlePincodeSubmit = (val) => {
        const cleaned = val.replace(/\D/g, '').slice(0, 6);
        setPincodeInput(cleaned);
        setPincode(cleaned);
    };

    if (cartItems.length === 0) {
        return (
            <div className="cart-page">
                <div className="container">
                    <div className="empty-cart-page">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                            <line x1="3" y1="6" x2="21" y2="6"></line>
                            <path d="M16 10a4 4 0 0 1-8 0"></path>
                        </svg>
                        <h1>Your cart feels lonely</h1>
                        <p>Discover products that match your identity and add them here.</p>
                        <Link href="/products" className="shop-now-btn">Explore Collection</Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="cart-page">
            <div className="container">
                <div className="cart-page-header">
                    <h1>Shopping Bag</h1>
                    <p>{cartItems.length} {cartItems.length === 1 ? 'item' : 'items'} in your bag</p>
                </div>

                <div className="cart-page-grid">
                    <div className="cart-items-section">
                        <div className="cart-table-header">
                            <span>Product</span>
                            <span>Quantity</span>
                            <span>Total</span>
                        </div>
                        {cartItems.map((item) => (
                            <div key={item.ID} className="cart-page-item">
                                <div className="item-main">
                                    <div className="item-img">
                                        {item.ID === 'UPS-99' ? (
                                             <div className="mystery-icon-placeholder">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <circle cx="12" cy="12" r="10"></circle>
                                                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                                                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                                                </svg>
                                            </div>
                                        ) : (
                                            <img src={item.ImageURL || '/products/placeholder.webp'} alt={item.Name} />
                                        )}
                                    </div>
                                    <div className="item-info">
                                        <h3>{item.Name}</h3>
                                        <p>{item.Material}</p>
                                        {item.Variant && <span className="item-variant-pill">{item.Variant}</span>}
                                        <span className="price-tag">{formatPrice(item.Price)}</span>
                                        <button
                                            className="item-remove-link"
                                            onClick={() => removeFromCart(item.ID)}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                                <div className="item-qty">
                                    <div className="qty-box">
                                        <button onClick={() => updateQuantity(item.ID, -1)}>-</button>
                                        <span>{item.quantity}</span>
                                        <button onClick={() => updateQuantity(item.ID, 1)}>+</button>
                                    </div>
                                </div>
                                <div className="item-total">
                                    {formatPrice(item.Price * item.quantity)}
                                </div>
                            </div>
                        ))}

                        <div className="cart-page-actions">
                            <Link href="/products" className="continue-link">&larr; Continue Shopping</Link>
                            <button className="clear-cart-link" onClick={clearCart}>Clear Cart</button>
                        </div>
                    </div>

                    <div className="cart-summary-section">
                        <div className="glass-card summary-card">
                            <h2>Order Summary</h2>

                            {/* Pincode / Delivery Estimator */}
                            <div className="pincode-section">
                                <label className="pincode-label" htmlFor="cart-pincode-input">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                        <circle cx="12" cy="10" r="3"></circle>
                                    </svg>
                                    <span>Delivery Location</span>
                                </label>
                                <div className="pincode-input-group">
                                    <input
                                        id="cart-pincode-input"
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="Enter 6-digit Pincode"
                                        value={pincodeInput}
                                        maxLength={6}
                                        onChange={(e) => handlePincodeSubmit(e.target.value)}
                                    />
                                    {deliveryInfo.status === 'jaipur' && (
                                        <span className="pincode-badge badge-jaipur">Jaipur (₹50)</span>
                                    )}
                                    {deliveryInfo.status === 'india' && (
                                        <span className="pincode-badge badge-india">All India (₹100)</span>
                                    )}
                                </div>

                                {deliveryInfo.status === 'outside_india' && (
                                    <div className="pincode-alert-banner">
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                                            <circle cx="12" cy="12" r="10"></circle>
                                            <line x1="12" y1="8" x2="12" y2="12"></line>
                                            <line x1="12" y1="16" x2="12.01" y2="16"></line>
                                        </svg>
                                        <span>Delivery not available outside India</span>
                                    </div>
                                )}
                                {deliveryInfo.status === 'jaipur' && (
                                    <p className="pincode-hint-text success-text">
                                        ⚡ Local Express Delivery in Jaipur applied (₹50).
                                    </p>
                                )}
                                {deliveryInfo.status === 'india' && (
                                    <p className="pincode-hint-text info-text">
                                        📦 Standard Nationwide Shipping applied (₹100).
                                    </p>
                                )}
                                {deliveryInfo.status === 'unentered' && (
                                    <p className="pincode-hint-text">
                                        Enter your delivery pincode to fix shipping rate (Jaipur: ₹50, Rest of India: ₹100).
                                    </p>
                                )}
                            </div>

                            {/* Promo Section */}
                            <div className="promo-section">
                                <button 
                                    className="promo-toggle-btn" 
                                    onClick={() => setIsOffersOpen(!isOffersOpen)}
                                >
                                    <div className="promo-btn-left">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                                            <line x1="7" y1="7" x2="7.01" y2="7"></line>
                                        </svg>
                                        <span>Offers & Promos</span>
                                        {appliedPromo && <span className="active-dot"></span>}
                                    </div>
                                    <svg className={`chevron ${isOffersOpen ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <polyline points="6 9 12 15 18 9"></polyline>
                                    </svg>
                                </button>
                                
                                {isOffersOpen && (
                                    <div className="promo-content">
                                        {appliedPromo ? (
                                            <div className="applied-promo">
                                                <div className="promo-badge">
                                                    <span className="promo-code-text">{appliedPromo.code}</span>
                                                    <span className="promo-discount-text">-{appliedPromo.discountPercentage}% OFF</span>
                                                </div>
                                                <button className="remove-promo-btn" onClick={removePromoCode}>Remove</button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="promo-input-group">
                                                    <input 
                                                        type="text" 
                                                        placeholder="Enter promo code" 
                                                        value={promoInput}
                                                        onChange={(e) => {
                                                            setPromoInput(e.target.value.toUpperCase());
                                                            setPromoError('');
                                                        }}
                                                    />
                                                    <button 
                                                        onClick={() => {
                                                            if (!promoInput) return;
                                                            const res = applyPromoCode(promoInput);
                                                            if (!res.success) setPromoError(res.message);
                                                            else setPromoInput('');
                                                        }}
                                                    >
                                                        Apply
                                                    </button>
                                                </div>
                                                {promoError && <p className="promo-error">{promoError}</p>}
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="summary-details">
                                <div className="summary-row">
                                    <span>Subtotal</span>
                                    <span>{formatPrice(currentTotal)}</span>
                                </div>
                                
                                {appliedPromo && (
                                    <div className="summary-row discount-row">
                                        <span>Discount ({appliedPromo.code})</span>
                                        <span>-{formatPrice(discountAmount)}</span>
                                    </div>
                                )}

                                <div className="summary-row">
                                    <span>Delivery Fee</span>
                                    {deliveryInfo.status === 'jaipur' ? (
                                        <span className="delivery-fee-badge jaipur">₹50 (Jaipur)</span>
                                    ) : deliveryInfo.status === 'india' ? (
                                        <span className="delivery-fee-badge india">₹100 (All India)</span>
                                    ) : deliveryInfo.status === 'outside_india' ? (
                                        <span className="delivery-fee-badge unavailable">Not Available</span>
                                    ) : (
                                        <span className="delivery-fee-badge prompt">Enter Pincode</span>
                                    )}
                                </div>
                            </div>

                            <div className="summary-total">
                                <div className="summary-row final">
                                    <span>Total</span>
                                    <span>{deliveryInfo.status === 'outside_india' ? '—' : formatPrice(finalTotal)}</span>
                                </div>
                                <p className="tax-inclusive">Inclusive of all taxes</p>
                            </div>

                            {/* Cart Page Upsell */}
                            {!cartItems.some(item => item.ID === 'UPS-99') && (
                                <div className="cart-page-upsell">
                                    <div className="upsell-badge">Limited Offer</div>
                                    <p>Add a mystery <strong>WhoAmI Keychain</strong> for just ₹99!</p>
                                    <button
                                        className="add-upsell-btn"
                                        onClick={() => addToCart({
                                            ID: 'UPS-99',
                                            Name: 'Mystery Keychain Bundle',
                                            Price: 99,
                                            Material: 'PLA/Resin',
                                            ImageURL: null
                                        })}
                                    >
                                        + Add to Bag
                                    </button>
                                </div>
                            )}

                            <button 
                                className={`page-checkout-btn ${deliveryInfo.status === 'outside_india' ? 'disabled' : ''}`} 
                                onClick={handleCheckout}
                                disabled={deliveryInfo.status === 'outside_india'}
                            >
                                {deliveryInfo.status === 'outside_india' 
                                    ? 'Delivery Not Available Outside India' 
                                    : 'Checkout via WhatsApp'}
                            </button>

                            <div className="trust-badges">
                                <div className="badge">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                                    </svg>
                                    Secure Ordering
                                </div>
                                <div className="badge">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <circle cx="12" cy="12" r="10"></circle>
                                        <path d="M12 8v4l3 3"></path>
                                    </svg>
                                    Dispatches in 3-5 Days
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
