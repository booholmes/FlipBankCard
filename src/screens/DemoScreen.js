import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';

import FlipBankCard from '../components/FlipBankCard';
import GlassOrb from '../components/GlassOrb';
import { Colors, Fonts, Sizes } from '../theme';
import {
  PLACEHOLDERS,
  groupNumber,
  splitNumber,
  splitCvc,
  splitExpiry,
  formatExpiryInput,
  sanitizeExpiryDigits,
  formatCardHolderName,
  NAME_MAX_LENGTH,
  digitsFor,
  cvcDigitsFor,
  isAmexNumber,
} from '../utils/mask';

/**
 * A dependency-free demo: plain text inputs stand in for the Stripe CardField,
 * so you can clone this repo and see the card working without any API keys.
 *
 * These inputs *do* hold the digits, so the card mirrors what you type. The
 * production screen cannot do that — see src/examples/AddCardScreen.stripe.js.
 *
 * Type a number starting 34 or 37 to watch the grouping switch to Amex's 4-6-5
 * and the security code grow to four digits.
 */
export default function DemoScreen() {
  const cardRef = useRef(null);
  const numberRef = useRef(null);
  const expiryRef = useRef(null);
  const cvcRef = useRef(null);

  const [name, setName] = useState('');
  const [numberDigits, setNumberDigits] = useState('');
  const [expiryDigits, setExpiryDigits] = useState('');
  const [cvcDigits, setCvcDigits] = useState('');

  const isAmex = isAmexNumber(numberDigits);
  const cvc = cvcDigits.slice(0, cvcDigitsFor(isAmex));

  const faceFront = () => cardRef.current?.flipToFront();
  const faceBack = () => cardRef.current?.flipToBack();

  const onNumberChange = (text) => {
    const digits = text.replace(/\D/g, '');
    const amex = isAmexNumber(digits);
    const next = digits.slice(0, digitsFor(amex));

    faceFront();
    setNumberDigits(next);
    if (next.length === digitsFor(amex)) {
      expiryRef.current?.focus();
    }
  };

  const onExpiryChange = (text) => {
    const previous = formatExpiryInput(expiryDigits);
    let raw = text.replace(/\D/g, '');
    if (text.length < previous.length && /\D$/.test(previous)) {
      raw = raw.slice(0, -1);
    }

    const next = sanitizeExpiryDigits(raw);
    faceFront();
    setExpiryDigits(next);
    if (next.length === 4) {
      cvcRef.current?.focus();
    }
  };

  const onCvcChange = (text) => {
    const limit = cvcDigitsFor(isAmex);
    const digits = text.replace(/\D/g, '').slice(0, limit);
    const wasIncomplete = cvc.length < limit;

    setCvcDigits(digits);
    if (wasIncomplete && digits.length === limit) {
      Keyboard.dismiss();
    } else {
      faceBack();
    }
  };

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => {
      if (!cvcRef.current?.isFocused()) {
        cardRef.current?.flipToFront();
      }
    });
    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <GlassOrb
        id="orb1"
        size={200}
        peak={0.16}
        color={Colors.orbLight}
        style={styles.orb1}
      />
      <GlassOrb
        id="orb2"
        size={180}
        peak={0.12}
        color={Colors.orbLight}
        style={styles.orb2}
      />
      <GlassOrb
        id="orb3"
        size={170}
        peak={0.1}
        color={Colors.orbLight}
        style={styles.orb3}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          <FlipBankCard
            ref={cardRef}
            BackdropComponent={BlurView}
            backdropProps={{
              intensity: 24,
              tint: 'dark',
              blurMethod: 'dimezisBlurView',
            }}
            cardNumber={splitNumber(numberDigits, isAmex)}
            cardHolderName={
              name ? { filled: name } : { remaining: PLACEHOLDERS.name }
            }
            cardExpiry={splitExpiry(expiryDigits)}
            cardCvc={splitCvc(cvc, isAmex)}
          />

          <View style={styles.form}>
            <Text style={styles.label}>Cardholder name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(text) => {
                faceFront();
                setName(formatCardHolderName(text));
              }}
              onFocus={faceFront}
              placeholder={PLACEHOLDERS.name}
              placeholderTextColor={Colors.text2}
              autoCapitalize="words"
              maxLength={NAME_MAX_LENGTH}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => numberRef.current?.focus()}
              accessibilityLabel="Cardholder name"
            />

            <Text style={styles.label}>Card number</Text>
            <TextInput
              ref={numberRef}
              style={[styles.input, styles.digitInput]}
              keyboardType="number-pad"
              value={groupNumber(numberDigits, isAmex)}
              onChangeText={onNumberChange}
              onFocus={faceFront}
              placeholder="0000 0000 0000 0000"
              placeholderTextColor={Colors.text2}
              accessibilityLabel="Card number"
            />

            <View style={styles.splitRow}>
              <View style={styles.splitColumn}>
                <Text style={styles.label}>Expiry</Text>
                <TextInput
                  ref={expiryRef}
                  style={[styles.input, styles.digitInput]}
                  keyboardType="number-pad"
                  value={formatExpiryInput(expiryDigits)}
                  onChangeText={onExpiryChange}
                  onFocus={faceFront}
                  placeholder={PLACEHOLDERS.expiry}
                  placeholderTextColor={Colors.text2}
                  accessibilityLabel="Expiry date, month and year"
                />
              </View>

              <View style={styles.splitColumn}>
                <Text style={styles.label}>Security code</Text>
                <TextInput
                  ref={cvcRef}
                  style={[styles.input, styles.digitInput]}
                  keyboardType="number-pad"
                  value={cvc}
                  onChangeText={onCvcChange}
                  placeholder={'0'.repeat(cvcDigitsFor(isAmex))}
                  placeholderTextColor={Colors.text2}
                  onFocus={faceBack}
                  onBlur={faceFront}
                  accessibilityLabel="Security code"
                  accessibilityHint="Flips the card to its back"
                />
              </View>
            </View>

            <Text style={styles.hint}>
              Tap the card to flip it, or focus the security code field.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    overflow: 'hidden',
  },
  orb1: { top: 10, left: -20 },
  orb2: { top: 0, right: -30 },
  orb3: { top: 70, left: 130 },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingTop: 24,
    paddingBottom: 32,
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
    backgroundColor: Colors.inputFill,
    borderRadius: 24,
    height: 48,
    paddingHorizontal: 18,
    marginBottom: 14,
    fontFamily: Fonts.regular,
    ...Sizes.s16,
    color: Colors.text1,
    letterSpacing: 0.2,
  },
  digitInput: {
    letterSpacing: 0.8,
  },
  splitRow: {
    flexDirection: 'row',
    gap: 12,
  },
  splitColumn: {
    flex: 1,
  },
  hint: {
    fontFamily: Fonts.regular,
    ...Sizes.s13,
    color: Colors.text2,
    marginLeft: 4,
  },
});
