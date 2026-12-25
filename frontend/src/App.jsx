import { useState, useEffect, useRef } from "react";
import {
    Bot, Send, Utensils, ShoppingCart,
    MapPin, ShieldCheck, Plus, LoaderCircle,
    CheckCircle, XCircle
} from "lucide-react";

import ReactMarkdown from "react-markdown";

import {
    startSession,
    sendMessage,
    confirmOrder,
    rejectOrder
} from "./api";

import "./App.css";

function App() {
    const [sessionId, setSessionId] = useState("");
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [pending, setPending] = useState(null);
    const [address, setAddress] = useState("");
    const [budgetConfirmed, setBudgetConfirmed] = useState(false);
    const [lastOrder, setLastOrder] = useState(null);

    const bottomRef = useRef(null);
    const initialized = useRef(false);
    const busyRef = useRef(false);

    const suggestions = [
        "Find vegetarian food under ₹300",
        "Suggest something spicy",
        "Show my cart",
        "Track my latest order"
    ];

    async function initialize() {
        if (busyRef.current) return;

        busyRef.current = true;
        setLoading(true);
        setError("");

        try {
            const data = await startSession();

            setSessionId(data.sessionId);
            setMessages([
                {
                    role: "assistant",
                    text: data.message
                }
            ]);

            setPending(null);
            setLastOrder(null);
            setAddress("");
            setBudgetConfirmed(false);
            setInput("");

        } catch {
            setError("Unable to connect to the backend.");
        } finally {
            busyRef.current = false;
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!initialized.current) {
            initialized.current = true;
            initialize();
        }
    }, []);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages, loading, pending]);

    function addMessage(role, text, details = null) {
        setMessages(previous => [
            ...previous,
            { role, text, details }
        ]);
    }

    function handleError(err) {
        setError(
            err.response?.data?.error ||
            "Something went wrong. Please try again."
        );
    }

    async function handleSend(text = input) {
        const message = text.trim();

        if (!message || !sessionId || busyRef.current) return;

        busyRef.current = true;
        setInput("");
        setLoading(true);
        setError("");
        setPending(null);
        setBudgetConfirmed(false);

        addMessage("user", message);

        try {
            const data = await sendMessage(sessionId, message);

            addMessage("assistant", data.reply, {
                toolCalls: data.toolCalls,
                usage: data.usage,
                latencyMs: data.latencyMs
            });

            setPending(data.pendingConfirmation || null);

        } catch (err) {
            handleError(err);
        } finally {
            busyRef.current = false;
            setLoading(false);
        }
    }

    async function handleConfirm() {
        if (!pending || busyRef.current) return;

        if (!address.trim()) {
            setError("Please enter a delivery address.");
            return;
        }

        if (pending.requiresBudgetConfirmation && !budgetConfirmed) {
            setError("Please approve the additional budget.");
            return;
        }

        busyRef.current = true;
        setLoading(true);
        setError("");

        try {
            const data = await confirmOrder(
                sessionId,
                pending.confirmationId,
                address,
                budgetConfirmed
            );

            addMessage("assistant", data.reply, {
                toolCalls: data.toolCalls,
                usage: data.usage,
                latencyMs: data.latencyMs
            });

            setLastOrder(data.order);
            setPending(null);
            setBudgetConfirmed(false);

        } catch (err) {
            handleError(err);
            setPending(null);
        } finally {
            busyRef.current = false;
            setLoading(false);
        }
    }

    async function handleReject() {
        if (!pending || busyRef.current) return;

        busyRef.current = true;
        setLoading(true);
        setError("");

        try {
            const data = await rejectOrder(sessionId);

            addMessage("assistant", data.reply);
            setPending(null);
            setBudgetConfirmed(false);

        } catch (err) {
            handleError(err);
        } finally {
            busyRef.current = false;
            setLoading(false);
        }
    }

    return (
        <div className="app">

            <header className="header">
                <div className="brand">
                    <div className="brand-icon">
                        <Utensils size={25} />
                    </div>
                    <div>
                        <h1>Twiggy Genie</h1>
                        <p>Your AI food ordering assistant</p>
                    </div>
                </div>

                <button
                    className="new-chat"
                    onClick={initialize}
                    disabled={loading}
                >
                    <Plus size={18} /> New Chat
                </button>
            </header>

            <main className="layout">

                <aside className="sidebar">
                    <h2>Your food preferences</h2>

                    <div className="profile-card">
                        <p><MapPin size={18} /> Bengaluru</p>
                        <p><ShieldCheck size={18} /> Vegetarian</p>
                        <p>Allergy: Peanut</p>
                        <p>Budget: ₹500</p>
                        <small>Demo user profile</small>
                    </div>

                    <h2>Quick actions</h2>

                    {suggestions.map(text => (
                        <button
                            key={text}
                            className="quick-action"
                            disabled={loading || !sessionId}
                            onClick={() => handleSend(text)}
                        >
                            {text}
                        </button>
                    ))}

                    {lastOrder && (
                        <div className="order-card">
                            <h3><CheckCircle size={18} /> Latest order</h3>
                            <p>₹{lastOrder.total}</p>
                            <small>{lastOrder.orderId}</small>

                            <button
                                className="quick-action"
                                disabled={loading}
                                onClick={() =>
                                    handleSend("Track my latest order")
                                }
                            >
                                Track order
                            </button>
                        </div>
                    )}

                    <div className="safety-note">
                        <ShieldCheck size={22} />
                        <p>
                            Genie checks food preferences, allergies
                            and budget before placing orders.
                        </p>
                    </div>
                </aside>

                <section className="chat-panel">

                    <div className="chat-heading">
                        <Bot size={24} />
                        <div>
                            <h2>Chat with Genie</h2>
                            <small>
                                {sessionId ? "Session connected" : "Connecting..."}
                            </small>
                        </div>

                        <button
                            className="cart-button"
                            disabled={loading || !sessionId}
                            onClick={() => handleSend("Show my cart")}
                        >
                            <ShoppingCart size={20} /> Cart
                        </button>
                    </div>

                    <div className="messages">

                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`message ${message.role}`}
                            >
                                {message.role === "assistant" && (
                                    <div className="avatar">
                                        <Bot size={21} />
                                    </div>
                                )}

                                <div className="bubble">
                                    {message.role === "assistant" ? (
                                        <ReactMarkdown>
                                            {message.text || ""}
                                        </ReactMarkdown>
                                    ) : (
                                        <p>{message.text}</p>
                                    )}

                                    {message.details && (
                                        <details className="diagnostics">
                                            <summary>Agent activity</summary>

                                            {message.details.toolCalls?.map(
                                                (tool, i) => (
                                                    <div key={i}>
                                                        {tool.name} —
                                                        {tool.success
                                                            ? " Success"
                                                            : " Failed"}
                                                    </div>
                                                )
                                            )}

                                            <div>
                                                Latency: {
                                                    message.details.latencyMs ?? 0
                                                } ms
                                            </div>

                                            <div>
                                                Tokens: {
                                                    message.details.usage?.totalTokens ?? 0
                                                }
                                            </div>
                                        </details>
                                    )}
                                </div>
                            </div>
                        ))}

                        {pending && (
                            <div className="confirmation-card">
                                <h3>
                                    <ShoppingCart size={21} />
                                    Order confirmation
                                </h3>

                                <p>Review your order before confirming.</p>

                                {pending.items?.map((item, i) => (
                                    <div className="item-row" key={i}>
                                        <span>
                                            {item.name} × {item.quantity}
                                        </span>
                                        <strong>
                                            ₹{Number(item.price) * item.quantity}
                                        </strong>
                                    </div>
                                ))}

                                <div className="total-row">
                                    <strong>Total</strong>
                                    <strong>₹{pending.total}</strong>
                                </div>

                                <label htmlFor="address">
                                    Delivery address
                                </label>

                                <textarea
                                    id="address"
                                    value={address}
                                    maxLength={500}
                                    disabled={loading}
                                    onChange={e => setAddress(e.target.value)}
                                    placeholder="Enter your delivery address"
                                />

                                {pending.requiresBudgetConfirmation && (
                                    <label className="budget-warning">
                                        <input
                                            type="checkbox"
                                            checked={budgetConfirmed}
                                            disabled={loading}
                                            onChange={e =>
                                                setBudgetConfirmed(e.target.checked)
                                            }
                                        />
                                        I approve the additional budget.
                                    </label>
                                )}

                                <small>
                                    Confirmation expires after five minutes.
                                </small>

                                <div className="confirmation-actions">
                                    <button
                                        className="reject-button"
                                        disabled={loading}
                                        onClick={handleReject}
                                    >
                                        <XCircle size={18} /> Reject
                                    </button>

                                    <button
                                        className="confirm-button"
                                        disabled={
                                            loading ||
                                            !address.trim() ||
                                            (
                                                pending.requiresBudgetConfirmation &&
                                                !budgetConfirmed
                                            )
                                        }
                                        onClick={handleConfirm}
                                    >
                                        <CheckCircle size={18} />
                                        Confirm order
                                    </button>
                                </div>
                            </div>
                        )}

                        {loading && (
                            <div className="loading">
                                <LoaderCircle size={20} className="spinner" />
                                Genie is working...
                            </div>
                        )}

                        {error && (
                            <div className="error-message" role="alert">
                                {error}
                            </div>
                        )}

                        <div ref={bottomRef} />
                    </div>

                    <form
                        className="input-area"
                        onSubmit={e => {
                            e.preventDefault();
                            handleSend();
                        }}
                    >
                        <input
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            placeholder="Ask Genie anything..."
                            maxLength={2000}
                            disabled={loading || !sessionId}
                            aria-label="Chat message"
                        />

                        <button
                            type="submit"
                            disabled={
                                loading || !input.trim() || !sessionId
                            }
                            aria-label="Send message"
                        >
                            <Send size={21} />
                        </button>
                    </form>

                    <footer>
                        AI-powered food ordering · Simulated orders only
                    </footer>

                </section>
            </main>
        </div>
    );
}

export default App;