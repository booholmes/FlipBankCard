/**
 * Real-world usage: the add-card screen from the app this component was built for.
 *
 * Included as a reference rather than as part of the runnable demo, because it
 * needs @stripe/stripe-react-native and a server that can attach a payment
 * method to a customer. All keys and URLs come from the environment — see
 * .env.example.
 *
 * Worth noting for anyone reading: raw card numbers never enter this file's
 * state. Stripe's <CardField> renders a native view that keeps the PAN inside
 * the SDK and hands back only metadata (brand, last4, validity flags). The card
 * preview is driven entirely by that metadata, which is why it shows dots
 * rather than digits — it genuinely does not have the digits to show.
 */

import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  Pressable,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { CardField, useStripe } from '@stripe/stripe-react-native';

import FlipBankCard from '../components/FlipBankCard';
import { Colors, Fonts, Sizes } from '../theme';
import {
  PLACEHOLDERS,
  maskedNumber,
  maskedCvc,
  splitExpiry,
  formatCardHolderName,
  NAME_MAX_LENGTH,
  digitsFor,
  cvcDigitsFor,
} from '../utils/mask';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export default function AddCardScreen({ onSuccess }) {
  const { createPaymentMethod } = useStripe();
  const cardRef = useRef(null);

  const [name, setName] = useState('');
  const [cardDetails, setCardDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  const isAmex = cardDetails?.brand === 'amex';
  const isComplete = Boolean(cardDetails?.complete);

  const previewNumber =
    cardDetails?.validNumber === 'Valid'
      ? { filled: maskedNumber(digitsFor(isAmex), isAmex) }
      : { remaining: maskedNumber(0, isAmex) };

  const previewCvc =
    cardDetails?.validCVC === 'Valid'
      ? { filled: maskedCvc(cvcDigitsFor(isAmex), isAmex) }
      : { remaining: maskedCvc(0, isAmex) };

  const previewExpiry = splitExpiry(
    cardDetails?.expiryMonth
      ? `${String(cardDetails.expiryMonth).padStart(2, '0')}${String(
          cardDetails.expiryYear,
        ).slice(-2)}`
      : '',
  );

  const focusedField = useRef(null);

  const assertFace = () => {
    if (focusedField.current === 'Cvc') {
      cardRef.current?.flipToBack();
    } else {
      cardRef.current?.flipToFront();
    }
  };

  const handleFocus = (field) => {
    focusedField.current = field;
    assertFace();
  };

  const handleBlur = () => {
    focusedField.current = null;
    cardRef.current?.flipToFront();
  };

  const handleAddCard = async () => {
    if (!name.trim()) {
      Alert.alert('Name needed', 'Enter the name printed on the card.');
      return;
    }

    if (!isComplete) {
      Alert.alert('Card incomplete', 'Fill in the number, expiry and security code.');
      return;
    }

    setLoading(true);

    try {
      const { paymentMethod, error } = await createPaymentMethod({
        paymentMethodType: 'Card',
        billingDetails: { name: name.trim() },
      });

      if (error) {
        Alert.alert('Card declined', error.message);
        return;
      }

      const response = await fetch(`${API_URL}/attach-payment-method`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await getIdToken()}`,
        },
        body: JSON.stringify({ paymentMethodId: paymentMethod.id }),
      });

      if (!response.ok) {
        throw new Error(`attach-payment-method returned ${response.status}`);
      }

      onSuccess?.(await response.json());
    } catch (err) {
      console.error('[AddCardScreen]', err);
      Alert.alert('Something went wrong', 'The card was not saved. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <FlipBankCard
        ref={cardRef}
        cardNumber={previewNumber}
        cardHolderName={name ? { filled: name } : { remaining: PLACEHOLDERS.name }}
        cardExpiry={previewExpiry}
        cardCvc={previewCvc}
      />

      <View style={styles.form}>
        <Text style={styles.label}>Cardholder name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={(text) => setName(formatCardHolderName(text))}
          placeholder={PLACEHOLDERS.name}
          placeholderTextColor={Colors.text2}
          autoCapitalize="words"
          maxLength={NAME_MAX_LENGTH}
          accessibilityLabel="Cardholder name"
        />

        <Text style={styles.label}>Card details</Text>
        <View style={styles.cardFieldWrapper}>
          <CardField
            postalCodeEnabled={false}
            placeholders={{
              number: '0000 0000 0000 0000',
              expiration: 'MM/YY',
              cvc: 'CVC',
            }}
            cardStyle={{
              backgroundColor: Colors.button2,
              textColor: Colors.text1,
              placeholderColor: Colors.text2,
              borderRadius: 12,
              fontSize: 16,
            }}
            style={styles.cardField}
            onCardChange={(details) => {
              setCardDetails(details);
              assertFace();
            }}
            onFocus={handleFocus}
            onBlur={handleBlur}
          />
        </View>

        <Text style={styles.hint}>
          Card details are encrypted by Stripe and never stored on this device.
        </Text>

        <Pressable
          style={[styles.button, (!isComplete || loading) && styles.buttonDisabled]}
          disabled={!isComplete || loading}
          onPress={handleAddCard}
          accessibilityRole="button"
          accessibilityLabel="Save card"
          accessibilityState={{ disabled: !isComplete || loading, busy: loading }}>
          {loading ? (
            <ActivityIndicator color={Colors.text1} />
          ) : (
            <Text style={styles.buttonText}>Save card</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

/**
 * Replace with however your app gets a session token — Firebase Auth, Supabase,
 * your own JWT. The server needs it to know which customer to attach the card to.
 */
async function getIdToken() {
  throw new Error('Wire up your auth provider here.');
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 24,
  },
  form: {
    width: '88%',
    alignSelf: 'center',
    paddingTop: 15,
  },
  label: {
    fontFamily: Fonts.regular,
    ...Sizes.s14,
    color: Colors.text1,
    marginBottom: 6,
    marginLeft: 4,
  },
  input: {
    backgroundColor: Colors.button2,
    borderRadius: 24,
    height: 48,
    paddingHorizontal: 18,
    marginBottom: 14,
    fontFamily: Fonts.regular,
    ...Sizes.s16,
    color: Colors.text1,
  },
  cardFieldWrapper: {
    backgroundColor: Colors.button2,
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 15,
    marginBottom: 10,
  },
  cardField: {
    width: '100%',
    height: 50,
  },
  hint: {
    fontFamily: Fonts.regular,
    ...Sizes.s13,
    color: Colors.text2,
    marginLeft: 4,
    marginBottom: 20,
  },
  button: {
    backgroundColor: Colors.button2,
    borderRadius: 24,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontFamily: Fonts.regular,
    ...Sizes.s16,
    color: Colors.text1,
  },
});
