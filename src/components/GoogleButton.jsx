import { useEffect, useRef, useState } from "react";

const SCRIPT = "https://accounts.google.com/gsi/client";
let loading = null;

function loadGoogle() {
  loading ??= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id);
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve(window.google.accounts.id);
    s.onerror = () => { loading = null; s.remove(); reject(new Error("blocked")); };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Google's own sign-in button (their rules require using it as-is). Calls
 * onCredential(idToken); the backend verifies it. Nothing loads from Google
 * until this is on screen.
 */
export default function GoogleButton({ clientId, dark, text = "signin_with", onCredential }) {
  const box = useRef(null);
  const handler = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => { handler.current = onCredential; }, [onCredential]);

  useEffect(() => {
    let live = true;
    loadGoogle().then((id) => {
      if (!live || !box.current) return;
      id.initialize({ client_id: clientId, callback: (r) => handler.current(r.credential) });
      box.current.replaceChildren();
      id.renderButton(box.current, {
        theme: dark ? "filled_black" : "outline", size: "large", shape: "pill", text,
        width: Math.min(400, box.current.offsetWidth), locale: "en",
      });
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [clientId, dark, text]);

  if (failed) {
    return (
      <p style={{ margin: 0, textAlign: "center", fontSize: 13, color: "#718096", fontFamily: "'Quicksand',sans-serif" }}>
        Google sign-in couldn&rsquo;t load. Use your email instead.
      </p>
    );
  }
  return <div ref={box} style={{ minHeight: 44, display: "flex", justifyContent: "center", colorScheme: "light" }} />;
}
