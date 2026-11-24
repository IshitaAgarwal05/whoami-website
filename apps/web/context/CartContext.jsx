'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import config from '../config';
import { formatPrice } from '../utils/formatPrice';
import Toast from '../components/Toast/Toast';

const CartContext = createContext();

export const getDeliveryInfo = (code) => {
    const cleanCode = (code || '').toString().trim().replace(/\s+/g, '');
    if (!cleanCode) {
        return {
            status: 'unentered',
            fee: null,
            location: null,
            message: 'Enter delivery pincode',
            deliverable: false
        };
    }

    // Check if not 6 digits or contains non-numeric characters
    const isSixDigit = /^\d{6}$/.test(cleanCode);
    if (!isSixDigit) {
        return {
            status: 'outside_india',
            fee: null,
            location: 'Outside India',
            message: 'Delivery not available outside India',
            deliverable: false
        };
    }

    // Indian PIN codes must start with digits 1-9
    if (!/^[1-9]/.test(cleanCode)) {
        return {
            status: 'outside_india',
            fee: null,
            location: 'Invalid PIN Code',
            message: 'Delivery not available outside India',
            deliverable: false
        };
    }

    // Check for Jaipur (starts with 302, e.g. 302001 - 302039)
    if (cleanCode.startsWith('302')) {
        return {
            status: 'jaipur',
            fee: 50,
            location: 'Jaipur, Rajasthan',
            message: 'Jaipur Delivery (₹50)',
            deliverable: true
        };
    }

    // All other valid Indian PIN codes
    return {
        status: 'india',
        fee: 100,
        location: 'All India',
        message: 'Standard India Delivery (₹100)',
        deliverable: true
    };
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};

export const CartProvider = ({ children }) => {
    const [cartItems, setCartItems] = useState([]);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [toast, setToast] = useState(null);
    const [appliedPromo, setAppliedPromo] = useState(null);
    const [pincode, setPincodeState] = useState('');
    const [deliveryInfo, setDeliveryInfo] = useState({
        status: 'unentered',
        fee: null,
        location: null,
        message: 'Enter delivery pincode',
        deliverable: false
    });

    // Initial load from localStorage
    useEffect(() => {
        try {
            const savedCart = localStorage.getItem('whoami_cart');
            if (savedCart) {
                setCartItems(JSON.parse(savedCart));
            }
            const savedPincode = localStorage.getItem('whoami_pincode');
            if (savedPincode) {
                setPincodeState(savedPincode);
                setDeliveryInfo(getDeliveryInfo(savedPincode));
            }
        } catch (e) {
            console.warn('Failed to parse cart/pincode from localStorage:', e);
        }
    }, []);

    // Persist to localStorage on change
    useEffect(() => {
        if (cartItems.length > 0 || localStorage.getItem('whoami_cart')) {
            localStorage.setItem('whoami_cart', JSON.stringify(cartItems));
        }
    }, [cartItems]);

    const setPincode = useCallback((code) => {
        const clean = (code || '').toString().trim();
        setPincodeState(clean);
        const info = getDeliveryInfo(clean);
        setDeliveryInfo(info);
        if (clean) {
            localStorage.setItem('whoami_pincode', clean);
        } else {
            localStorage.removeItem('whoami_pincode');
        }
    }, []);

    const showToast = (message, type = 'success') => {
        setToast({ message, type });
    };

    const addToCart = (product, quantity = 1) => {
        setCartItems(prevItems => {
            const existingItem = prevItems.find(item => item.ID === product.ID);
            if (existingItem) {
                return prevItems.map(item =>
                    item.ID === product.ID
                        ? { ...item, quantity: item.quantity + quantity }
                        : item
                );
            }
            return [...prevItems, { ...product, quantity }];
        });
        showToast(`${product.Name} added to cart!`);
    };

    const removeFromCart = (productId) => {
        const itemToRemove = cartItems.find(item => item.ID === productId);
        setCartItems(prevItems => prevItems.filter(item => item.ID !== productId));
        if (itemToRemove) {
            showToast(`${itemToRemove.Name} removed`, 'info');
        }
    };

    const updateQuantity = (productId, delta) => {
        setCartItems(prevItems => {
            const updated = prevItems.map(item => {
                if (item.ID === productId) {
                    const newQty = item.quantity + delta;
                    if (newQty <= 0) return null;
                    return { ...item, quantity: newQty };
                }
                return item;
            }).filter(Boolean);

            const removedItem = prevItems.find(item => item.ID === productId);
            if (removedItem && !updated.find(item => item.ID === productId)) {
                setTimeout(() => showToast(`${removedItem.Name} removed`, 'info'), 0);
            }
            return updated;
        });
    };

    const clearCart = () => {
        setCartItems([]);
    };

    const getCartTotal = () => {
        return cartItems.reduce((total, item) => total + (item.Price * item.quantity), 0);
    };

    const VALID_PROMO_CODES = ['KAY20', 'NEW10', 'WHO15'];

    const applyPromoCode = (code) => {
        const upperCode = code.trim().toUpperCase();
        
        if (!VALID_PROMO_CODES.includes(upperCode)) {
            return { success: false, message: 'Invalid or expired promo code.' };
        }

        const regex = /^[A-Z]{3}(\d{2})$/;
        const match = upperCode.match(regex);
        
        if (!match) {
            return { success: false, message: 'Invalid promo code format.' };
        }
        
        const discountPercentage = parseInt(match[1], 10);
        
        setAppliedPromo({
            code: code.trim().toUpperCase(),
            discountPercentage
        });
        showToast(`Promo code ${code.trim().toUpperCase()} applied!`);
        return { success: true, message: `Applied ${discountPercentage}% discount!` };
    };

    const removePromoCode = () => {
        setAppliedPromo(null);
        showToast('Promo code removed', 'info');
    };

    const getDiscountAmount = () => {
        if (!appliedPromo) return 0;
        return getCartTotal() * (appliedPromo.discountPercentage / 100);
    };

    const getShippingFee = () => {
        if (deliveryInfo.status === 'jaipur') return 50;
        if (deliveryInfo.status === 'india') return 100;
        return null;
    };

    const handleCheckout = () => {
        if (cartItems.length === 0) return;

        // Pincode validation
        if (deliveryInfo.status === 'unentered' || !pincode) {
            showToast('Please enter your 6-digit delivery pincode.', 'info');
            return false;
        }

        if (deliveryInfo.status === 'outside_india') {
            showToast('Delivery not available outside India. Please provide a valid Indian pincode.', 'error');
            return false;
        }

        let message = "Hi, I want to order:\n\n";
        cartItems.forEach((item, index) => {
            message += `${index + 1}. ${item.Name} – ${formatPrice(item.Price)} x ${item.quantity}\n`;
        });

        // Dynamic offers & promotions from items/database
        const matchedOffers = [];
        cartItems.forEach(item => {
            if (item.offers && item.offers.length > 0) {
                item.offers.forEach(o => {
                    if (!matchedOffers.some(existing => existing.title === o.title)) {
                        matchedOffers.push(o);
                    }
                });
            } else if (item.offer) {
                if (!matchedOffers.some(existing => existing.title === item.offer.title)) {
                    matchedOffers.push(item.offer);
                }
            } else if (item.badge && (item.badge.toLowerCase().includes('festive') || item.badge.toLowerCase().includes('diwali') || item.badge.toLowerCase().includes('offer'))) {
                matchedOffers.push({ title: item.badge, tagline: item.description });
            } else if (
                item.Name?.toLowerCase().includes('free ash catcher tray') ||
                (item.Name?.toLowerCase().includes('chota pandit') && item.Name?.toLowerCase().includes('tray')) ||
                (item.Variant?.toLowerCase().includes('tray'))
            ) {
                matchedOffers.push({ title: 'Diwali Festive Special', tagline: 'Includes FREE matching Ash Catcher Tray!' });
            }
        });

        if (matchedOffers.length > 0) {
            matchedOffers.forEach(o => {
                message += `\n🪔 ${o.title}: ${o.tagline || 'Special Offer Included'}\n`;
            });
        }

        const total = getCartTotal();
        let subtotal = total;
        
        message += `\nSubtotal: ${formatPrice(total)}`;
        
        if (appliedPromo) {
            const discountAmount = getDiscountAmount();
            subtotal = total - discountAmount;
            message += `\nPromo Code Applied: ${appliedPromo.code} (-${appliedPromo.discountPercentage}%)`;
            message += `\nDiscount: -${formatPrice(discountAmount)}`;
        }

        const shippingCharge = deliveryInfo.fee ?? 100;
        message += `\n📍 Delivery Location: ${deliveryInfo.location} (PIN: ${pincode})`;
        message += `\nDelivery Charge: ${formatPrice(shippingCharge)}`;

        const finalTotal = subtotal + shippingCharge;
        message += `\nFinal Total: ${formatPrice(finalTotal)}`;

        const encodedMessage = encodeURIComponent(message);
        window.open(`https://wa.me/${config.WHATSAPP_NUMBER}?text=${encodedMessage}`, '_blank');
        return true;
    };

    const getItemCount = () => {
        return cartItems.reduce((count, item) => count + item.quantity, 0);
    };

    const toggleDrawer = () => setIsDrawerOpen(!isDrawerOpen);

    const value = {
        cartItems,
        isDrawerOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getCartTotal,
        getItemCount,
        toggleDrawer,
        setIsDrawerOpen,
        formatPrice,
        handleCheckout,
        appliedPromo,
        applyPromoCode,
        removePromoCode,
        getDiscountAmount,
        pincode,
        setPincode,
        deliveryInfo,
        getShippingFee,
        isDeliverable: deliveryInfo.deliverable
    };

    return (
        <CartContext.Provider value={value}>
            {children}
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onComplete={() => setToast(null)}
                />
            )}
        </CartContext.Provider>
    );
};
