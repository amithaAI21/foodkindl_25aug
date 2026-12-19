import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  getKindliFallbackReply,
  KINDLI_SUGGESTIONS,
} from "../utils/kindliFallback";
import "../styles/KindliAssistant.css";

const KINDLI_IMAGE = "/images/kindliicon.webp";

export default function KindliAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      id: 0,
      role: "assistant",
      text: "Hi, I'm Kindli! Ask me about FoodKindl, our mission, food experiences, safety or partnerships. How can I help?",
    },
  ]);

  const panelId = useId();
  const nextId = useRef(1);
  const messagesRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);
  const closeRef = useRef(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (open) {
      closeRef.current?.focus();
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      launcherRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    const container = messagesRef.current;
    if (open && container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, open]);

  function closeChat() {
    restoreFocus.current = true;
    setOpen(false);
  }

  function askKindli(question) {
    const text = String(question ?? "").trim().slice(0, 500);
    if (!text) return;

    const userMessage = { id: nextId.current++, role: "user", text };
    const assistantMessage = {
      id: nextId.current++,
      role: "assistant",
      text: getKindliFallbackReply(text),
    };

    setMessages((previous) => [
      ...previous.slice(-40),
      userMessage,
      assistantMessage,
    ]);
    setInput("");
  }

  function submitMessage(event) {
    event.preventDefault();
    askKindli(input);
  }

  // The portal keeps the launcher and panel outside landing-page grids
  // and overflow:hidden containers, even when a hero uses transforms.
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fk-kindli-widget">
      {!open ? (
        <button
          ref={launcherRef}
          type="button"
          className="fk-kindli-launcher"
          onClick={() => setOpen(true)}
          aria-label="Open Kindli, FoodKindl assistant"
          aria-expanded={false}
          title="Ask Kindli"
        >
          <img
            src={KINDLI_IMAGE}
            alt=""
            width="58"
            height="58"
            decoding="async"
          />
        </button>
      ) : (
        <section
          id={panelId}
          role="dialog"
          aria-label="Kindli FoodKindl assistant"
          className="fk-kindli-panel"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              closeChat();
            }
          }}
        >
          <header className="fk-kindli-header">
            <img src={KINDLI_IMAGE} alt="" width="44" height="44" />
            <div className="fk-kindli-brand">
              <strong>Kindli</strong>
              <small>Your FoodKindl guide</small>
            </div>
            <button
              ref={closeRef}
              type="button"
              className="fk-kindli-close"
              onClick={closeChat}
              aria-label="Close Kindli"
            >
              ×
            </button>
          </header>

          <div
            ref={messagesRef}
            role="log"
            aria-label="Conversation with Kindli"
            aria-live="polite"
            aria-relevant="additions"
            className="fk-kindli-messages"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={
                  "fk-kindli-message " +
                  (message.role === "user"
                    ? "fk-kindli-user"
                    : "fk-kindli-assistant")
                }
              >
                {message.role === "assistant" && (
                  <img src={KINDLI_IMAGE} alt="" width="26" height="26" />
                )}
                <div className="fk-kindli-bubble">
                  <span className="fk-kindli-sr-only">
                    {message.role === "user" ? "You: " : "Kindli: "}
                  </span>
                  {message.text}
                </div>
              </div>
            ))}
          </div>

          <div className="fk-kindli-suggestions" aria-label="Suggested questions">
            {KINDLI_SUGGESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => askKindli(question)}
              >
                {question}
              </button>
            ))}
          </div>

          <form className="fk-kindli-form" onSubmit={submitMessage}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={500}
              autoComplete="off"
              placeholder="Ask about FoodKindl..."
              aria-label="Your question for Kindli"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send question"
            >
              Send
            </button>
          </form>

          <div className="fk-kindli-footer">
            <div className="fk-kindli-links">
              <Link to="/about" onClick={closeChat}>About</Link>
              <Link to="/contact" onClick={closeChat}>Contact</Link>
              <Link to="/safety" onClick={closeChat}>Safety Centre</Link>
            </div>
            <small>
              Kindli answers common questions using a built-in FoodKindl FAQ.
            </small>
          </div>
        </section>
      )}
    </div>,
    document.body
  );
}
