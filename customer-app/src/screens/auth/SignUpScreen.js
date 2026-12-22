// src/screens/auth/SignUpScreen.js
import React, { useState } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { COLORS } from '../../constants/colors';
import GlassCard from '../../components/GlassCard';
import { registerUser } from '../../firebase/authService';

const SignUpScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Error states for inline validation
  const [errors, setErrors] = useState({});

  const validate = () => {
    let newErrors = {};
    if (!name.trim() || name.length < 3) newErrors.name = 'Name must be at least 3 characters';
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Enter a valid email';
    if (!phone.trim() || phone.length < 10) newErrors.phone = 'Enter a valid phone number';
    if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignUp = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      await registerUser(email, password, name, phone);
      Toast.show({ 
        type: 'success', 
        text1: 'Success!', 
        text2: 'Account created! Welcome 🎂' 
      });
      navigation.navigate('Login');
    } catch (error) {
      Toast.show({ 
        type: 'error', 
        text1: 'Registration Failed', 
        text2: error.message 
      });
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (label, value, onChange, placeholder, options = {}) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrapper, errors[options.field] && styles.inputError]}>
        {options.icon && <Ionicons name={options.icon} size={20} color={COLORS.gray} style={styles.inputIcon} />}
        <TextInput 
          style={styles.input}
          placeholder={placeholder}
          value={value}
          onChangeText={(text) => {
            onChange(text);
            if (errors[options.field]) {
              setErrors({...errors, [options.field]: null});
            }
          }}
          {...options.props}
        />
        {options.togglePassword && (
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <Ionicons 
              name={showPassword ? "eye-off-outline" : "eye-outline"} 
              size={20} 
              color={COLORS.gray} 
            />
          </TouchableOpacity>
        )}
      </View>
      {errors[options.field] && <Text style={styles.errorText}>{errors[options.field]}</Text>}
    </View>
  );

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.black} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Account</Text>
        </View>

        <View style={styles.formContainer}>
          <GlassCard style={styles.card}>
            {renderInput('Full Name', name, setName, 'John Doe', { field: 'name', icon: 'person-outline' })}
            {renderInput('Email Address', email, setEmail, 'john@example.com', { field: 'email', icon: 'mail-outline', props: { keyboardType: 'email-address', autoCapitalize: 'none' } })}
            {renderInput('Phone Number', phone, setPhone, '03xx-xxxxxxx', { field: 'phone', icon: 'call-outline', props: { keyboardType: 'phone-pad' } })}
            {renderInput('Password', password, setPassword, '••••••••', { field: 'password', icon: 'lock-closed-outline', togglePassword: true, props: { secureTextEntry: !showPassword } })}
            {renderInput('Confirm Password', confirmPassword, setConfirmPassword, '••••••••', { field: 'confirmPassword', icon: 'lock-closed-outline', props: { secureTextEntry: !showPassword } })}

            <TouchableOpacity 
              style={styles.signUpBtn}
              onPress={handleSignUp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.signUpBtnText}>Create Account</Text>
              )}
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginText}>Login</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.black,
  },
  formContainer: {
    paddingHorizontal: 20,
  },
  card: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 52,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputError: {
    borderColor: COLORS.error,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.black,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  signUpBtn: {
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  signUpBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  footerText: {
    color: COLORS.gray,
    fontSize: 14,
  },
  loginText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
});

export default SignUpScreen;
