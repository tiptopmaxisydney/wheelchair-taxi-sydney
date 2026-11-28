"use client";

import { loadStripe } from "@stripe/stripe-js/pure";
import type { Stripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import CheckoutForm from "@/booking-widget/components/StripeCheckOutForm";
import { getStripeKey } from "@/booking-widget/utils/stripeKey";

// Load Stripe.js only when a payment form is actually shown (the "pure" import
// does not inject the script on page load). A blocked/failed load resolves to
// null instead of an unhandled rejection, and the next attempt retries.
// One Stripe.js instance per publishable key: Wheelchair bookings use their own Stripe account.
const stripePromises = new Map<string, Promise<Stripe | null>>();
const getStripe = () => {
  const key = getStripeKey();
  let p = stripePromises.get(key);
  if (!p) {
    p = loadStripe(key).catch((err) => {
      console.warn("Stripe.js failed to load", err);
      stripePromises.delete(key);
      return null;
    });
    stripePromises.set(key, p);
  }
  return p;
};

const StripeElement = (props: any) => {
  const clientSecret = props.clientSecret;
  const amount = props.amount;

  return (
    <>
      {clientSecret && (
        <Elements key={clientSecret} stripe={getStripe()} options={{ clientSecret }}>
          <CheckoutForm {...props} amount={amount} />
        </Elements>
      )}
    </>
  );
};

export default StripeElement;
