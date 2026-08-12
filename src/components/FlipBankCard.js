import React, {
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
  useCallback,
} from 'react';
import {
  Animated,
  View,
  Text,
  Image,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';

import { Colors, Fonts, Sizes } from '../theme';
import { useReduceMotion } from '../utils/a11y';
import { asSegments } from '../utils/mask';

const NAME_LINE_HEIGHT = 18;
const NAME_MAX_LINES = 2;
const NAME_CONTAINER_HEIGHT = NAME_LINE_HEIGHT * NAME_MAX_LINES;

const MAX_FONT_SCALE = 1;

const SplitText = ({ value, style, ...rest }) => {
  const { filled, remaining } = asSegments(value);

  return (
    <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={style} {...rest}>
      {filled}
      {remaining ? <Text style={styles.ghost}>{remaining}</Text> : null}
    </Text>
  );
};

const CardholderName = ({ value, align = 'flex-end' }) => (
  <View style={[styles.nameBox, { justifyContent: align }]}>
    <SplitText
      value={value}
      numberOfLines={NAME_MAX_LINES}
      ellipsizeMode="tail"
      style={styles.nameText}
    />
  </View>
);

const FlipBankCard = forwardRef(
  (
    {
      cardNumber = '',
      cardHolderName = '',
      cardExpiry = '',
      cardCvc = '',
      brandName = 'BANK NAME',
      logoSource,
      BackdropComponent = View,
      backdropProps,
    },
    ref,
  ) => {
    const animation = useRef(new Animated.Value(0)).current;
    const reduceMotion = useReduceMotion();
    const [isFlipped, setIsFlipped] = useState(false);
    const isFlippedRef = useRef(false);

    const rotateY = animation.interpolate({
      inputRange: [0, 180],
      outputRange: ['0deg', '180deg'],
    });

    const rotateYBack = animation.interpolate({
      inputRange: [0, 180],
      outputRange: ['180deg', '360deg'],
    });

    const setFlip = useCallback(
      (toValue) => {
        if (reduceMotion) {
          animation.setValue(toValue);
          return;
        }

        Animated.spring(animation, {
          toValue,
          useNativeDriver: true,
          friction: 8,
          tension: 10,
        }).start();
      },
      [animation, reduceMotion],
    );

    const applyFlip = useCallback(
      (next) => {
        if (isFlippedRef.current === next) {
          return;
        }
        isFlippedRef.current = next;
        setIsFlipped(next);
        setFlip(next ? 180 : 0);
      },
      [setFlip],
    );

    const flipToBack = useCallback(() => applyFlip(true), [applyFlip]);
    const flipToFront = useCallback(() => applyFlip(false), [applyFlip]);
    const flipCard = useCallback(
      () => applyFlip(!isFlippedRef.current),
      [applyFlip],
    );

    useImperativeHandle(ref, () => ({ flipToBack, flipToFront, flipCard }), [
      flipToBack,
      flipToFront,
      flipCard,
    ]);

    const frontHidden = isFlipped;
    const backHidden = !isFlipped;

    return (
      <TouchableWithoutFeedback
        onPress={flipCard}
        accessible
        accessibilityRole="button"
        accessibilityLabel={
          isFlipped ? 'Card, showing security code' : 'Card, showing card number'
        }
        accessibilityHint="Flips the card over">
        <View style={styles.cardContainer}>
          {/* Front */}
          <Animated.View
            style={[styles.card, styles.cardAbsolute, { transform: [{ rotateY }] }]}
            accessibilityElementsHidden={frontHidden}
            importantForAccessibility={frontHidden ? 'no-hide-descendants' : 'auto'}>
            <BackdropComponent style={styles.face} {...backdropProps}>
              <View style={styles.brandRow}>
                <Text
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                  style={styles.brandText}>
                  {brandName}
                </Text>
                {logoSource ? (
                  <Image source={logoSource} style={styles.logo} />
                ) : null}
              </View>

              <View style={styles.faceBody}>
                <SplitText
                  value={cardNumber}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={styles.numberText}
                />
                <View style={styles.detailRow}>
                  <CardholderName value={cardHolderName} align="center" />
                  <SplitText value={cardExpiry} style={styles.rowValueText} />
                </View>
              </View>
            </BackdropComponent>
          </Animated.View>

          {/* Back */}
          <Animated.View
            style={[styles.card, { transform: [{ rotateY: rotateYBack }] }]}
            accessibilityElementsHidden={backHidden}
            importantForAccessibility={backHidden ? 'no-hide-descendants' : 'auto'}>
            <BackdropComponent style={styles.face} {...backdropProps}>
              <View style={styles.magStripe} />
              <View style={[styles.detailRow, styles.backInset]}>
                <CardholderName value={cardHolderName} align="center" />
                <SplitText value={cardCvc} style={styles.rowValueText} />
              </View>
            </BackdropComponent>
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>
    );
  },
);

FlipBankCard.displayName = 'FlipBankCard';

const styles = StyleSheet.create({
  cardContainer: {
    height: 190,
  },
  card: {
    width: '88%',
    height: 180,
    marginTop: 5,
    alignSelf: 'center',
    backfaceVisibility: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  cardAbsolute: {
    position: 'absolute',
  },
  face: {
    backgroundColor: Colors.glassFill,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 20,
    overflow: 'hidden',
    padding: 20,
    gap: 10,
    height: '100%',
  },
  brandRow: {
    flexDirection: 'row',
    alignSelf: 'flex-end',
    alignItems: 'center',
    marginTop: 5,
    marginRight: 5,
  },
  brandText: {
    fontFamily: Fonts.regular,
    ...Sizes.s13,
    color: Colors.text1,
    letterSpacing: 0.3,
  },
  logo: {
    width: 24,
    height: 24,
    marginLeft: 5,
  },
  faceBody: {
    flex: 1,
    justifyContent: 'flex-end',
    marginHorizontal: 5,
  },
  numberText: {
    fontFamily: Fonts.regular,
    ...Sizes.s23,
    color: Colors.text1,
    letterSpacing: 1,
    marginBottom: 1,
    fontVariant: ['tabular-nums'],
  },
  magStripe: {
    height: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    marginHorizontal: -20,
    marginBottom: 20,
  },
  nameBox: {
    height: NAME_CONTAINER_HEIGHT,
    flexShrink: 1,
    marginRight: 12,
  },
  nameText: {
    fontFamily: Fonts.regular,
    ...Sizes.s15,
    color: Colors.text1,
    lineHeight: NAME_LINE_HEIGHT,
    letterSpacing: 0.1,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backInset: {
    marginHorizontal: 5,
  },
  rowValueText: {
    flexShrink: 0,
    fontFamily: Fonts.regular,
    ...Sizes.s15,
    color: Colors.text1,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  ghost: {
    color: Colors.textGhost,
  },
});

export default FlipBankCard;
