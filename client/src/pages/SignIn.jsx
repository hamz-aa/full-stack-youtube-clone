import api, { setAccessToken } from "../api";
import { useState } from "react";
import { useDispatch } from "react-redux";
import styled from "styled-components";
import { loginFailure, loginStart, loginSuccess } from "../redux/userSlice";
import { auth, provider, isFirebaseConfigured } from "../firebase";
import { signInWithPopup } from "firebase/auth";
import { useNavigate } from "react-router-dom";

const Container = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  height: calc(100vh - 56px);
  color: ${({ theme }) => theme.text};
  flex-direction: column;
`;

const Wrapper = styled.div`
  display: flex;
  align-items: center;
  flex-direction: column;
  background-color: ${({ theme }) => theme.bgLighter};
  border: 1px solid ${({ theme }) => theme.soft};
  padding: 20px 50px;
  gap: 10px;
  margin-top: 70px;
`;

const Title = styled.h1`
  font-size: 24px;
`;

const SubTitle = styled.h2`
  font-size: 20px;
  font-weight: 300;
`;

const Input = styled.input`
  border: 1px solid ${({ theme }) => theme.soft};
  border-radius: 3px;
  padding: 10px;
  background-color: transparent;
  width: 100%;
  color: ${({ theme }) => theme.text};
`;
const Button = styled.button`
  border-radius: 3px;
  border: none;
  padding: 10px 20px;
  cursor: pointer;
  font-weight: 500;
  background-color: ${({ theme }) => theme.soft};
  color: ${({ theme }) => theme.textSoft};
`;

const ErrorText = styled.p`
  color: #ff6b6b;
  font-size: 13px;
`;

const More = styled.div`
  display: flex;
  font-size: 12px;
  margin-top: 10px;
  color: ${({ theme }) => theme.textSoft};
`;

const Links = styled.div`
  margin-left: 50px;
`;
const Link = styled.span`
  margin-left: 30px;
`;

const SignIn = () => {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [signupName, setSignupName] = useState("");
  const [email, setEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [error, setError] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const signIn = async (credentials) => {
    dispatch(loginStart());
    try {
      const res = await api.post("/auth/signin", credentials);
      setAccessToken(res.data.accessToken);
      dispatch(loginSuccess(res.data.user));
      navigate("/");
    } catch (err) {
      dispatch(loginFailure());
      setError(err.response?.data?.message || "Sign in failed");
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setError("");
    signIn({ name, password });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/auth/signup", {
        name: signupName,
        email,
        password: signupPassword,
      });
    } catch (err) {
      setError(err.response?.data?.message || "Sign up failed");
      return;
    }
    // Signup does not start a session, so sign in with the new account.
    signIn({ name: signupName, password: signupPassword });
  };

  const signInWithGoogle = async () => {
    dispatch(loginStart());
    signInWithPopup(auth, provider)
      .then(async (res) => {
        // The server verifies this Firebase ID token before trusting the email.
        const idToken = await res.user.getIdToken();
        const server = await api.post("/auth/google", { idToken });
        setAccessToken(server.data.accessToken);
        dispatch(loginSuccess(server.data.user));
        navigate("/");
      })
      .catch(() => {
        dispatch(loginFailure());
        setError("Google sign-in failed");
      });
  };

  return (
    <Container>
      <Wrapper>
        <Title>Sign In</Title>
        <SubTitle>to Continue to UTube</SubTitle>
        {error && <ErrorText role="alert">{error}</ErrorText>}
        <Input
          placeholder="username"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleLogin(e)}
        />
        <Input
          placeholder="password"
          type="password"
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleLogin(e)}
        />
        <Button onClick={handleLogin}>Sign In</Button>
        <Title>or</Title>
        <Button
          onClick={signInWithGoogle}
          disabled={!isFirebaseConfigured}
          title={isFirebaseConfigured ? "" : "Firebase is not configured"}
        >
          Sign In with Google
        </Button>
        <Title>or</Title>
        <Input
          placeholder="username"
          onChange={(e) => setSignupName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSignup(e)}
        />
        <Input
          placeholder="email"
          type="email"
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSignup(e)}
        />
        <Input
          placeholder="password"
          type="password"
          onChange={(e) => setSignupPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSignup(e)}
        />
        <Button onClick={handleSignup}>Sign Up</Button>
      </Wrapper>
      <More>
        English(USA)
        <Links>
          <Link>Help</Link>
          <Link>Privacy</Link>
          <Link>Terms</Link>
        </Links>
      </More>
    </Container>
  );
};

export default SignIn;
