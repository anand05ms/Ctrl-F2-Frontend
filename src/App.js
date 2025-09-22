import React, { useEffect, useState } from "react";
import "./App.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

function App() {
  // Helpers to get saved question and timer or default
  const getSavedQuestion = () => {
    const saved = localStorage.getItem("currentQuestion");
    return saved ? parseInt(saved) : 1;
  };

  const getSavedTimer = (question) => {
    const saved = localStorage.getItem(`timer_${question}`);
    return saved ? parseInt(saved) : 600;
  };

  const [currentQuestion, setCurrentQuestion] = useState(getSavedQuestion);
  const [timer, setTimer] = useState(() => getSavedTimer(getSavedQuestion()));

  const [questionText, setQuestionText] = useState("");
  const [password, setPassword] = useState("");
  const [clue, setClue] = useState("");
  const [message, setMessage] = useState("");
  const [finished, setFinished] = useState(false);
  const [showClue, setShowClue] = useState(false);

  // Load question and reset timer when question changes
  useEffect(() => {
    // Reset timer state and localStorage for current question
    const savedTimer = getSavedTimer(currentQuestion);
    const resetTimerValue = savedTimer && savedTimer !== 0 ? savedTimer : 600;
    setTimer(resetTimerValue);
    localStorage.setItem(`timer_${currentQuestion}`, resetTimerValue);

    fetch(`${BACKEND_URL}/question/${currentQuestion}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.question) {
          setQuestionText(data.question);
          setPassword("");
          setMessage("");
          setShowClue(false);
          setClue("");
        }
      });
  }, [currentQuestion]);

  // Timer countdown
  useEffect(() => {
    if (timer <= 0) {
      localStorage.setItem(`timer_${currentQuestion}`, 0);
      if (currentQuestion === 5) {
        setShowClue(true);
        setFinished(true);
      }
      return;
    }
    if (showClue) return;

    const intervalId = setInterval(() => {
      setTimer((prev) => {
        const next = prev - 1;
        localStorage.setItem(`timer_${currentQuestion}`, next);
        return next;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [timer, showClue, currentQuestion]);

  // Save current question in localStorage when it changes
  useEffect(() => {
    localStorage.setItem("currentQuestion", currentQuestion);
  }, [currentQuestion]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`${BACKEND_URL}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: currentQuestion, password }),
    });
    const data = await res.json();

    if (data.success) {
      setMessage("Correct! Moving to next quest...");
      // Reset timer for NEXT question in localStorage
      if (currentQuestion < 5) {
        localStorage.setItem(`timer_${currentQuestion + 1}`, 600);
      }
      setTimeout(() => {
        if (currentQuestion < 5) {
          setShowClue(false);
          setClue("");
          setCurrentQuestion(currentQuestion + 1);
        } else {
          setFinished(true);
        }
      }, 2000);
    } else {
      setMessage("Wrong password. Try again!");
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const getSpecialMessage = () => {
    switch (currentQuestion) {
      case 2:
        return "🎉 Congratulations on reaching second quest!";
      case 3:
        return "🎉 Congratulations on reaching third quest!";
      case 4:
        return "🎉 Congratulations on reaching fourth quest!";
      case 5:
        return "🎉 Congratulations on reaching last quest! Thank you for participating!";
      default:
        return "";
    }
  };

  if (finished && currentQuestion !== 5) {
    return (
      <div className="App">
        <div className="content-box">
          <h1>Congratulations!</h1>
          <p>You have completed the treasure hunt.</p>
          <p>Thank you for participating!</p>
        </div>
      </div>
    );
  }

  if (finished && currentQuestion === 5) {
    return (
      <div className="App">
        <div className="content-box">
          <h1>Congratulations!</h1>
          <p>You have completed the treasure hunt.</p>
          <p>Thank you for participating!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <div className="content-box">
        <h1>Ctrl+F</h1>
        <p>
          <strong>Quest {currentQuestion}:</strong> {questionText}
        </p>

        <p>Clue will unlock in: {formatTime(timer)}</p>

        {!showClue && currentQuestion !== 5 && (
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">Submit</button>
          </form>
        )}

        {showClue && currentQuestion === 5 && (
          <p>
            <strong>Clue:</strong> {clue || "Clue unlocked!"}
          </p>
        )}

        {message && <p>{message}</p>}

        {getSpecialMessage() && (
          <h2 style={{ fontWeight: "bold", marginTop: "50px", color: "white" }}>
            {getSpecialMessage()}
          </h2>
        )}
      </div>
    </div>
  );
}

export default App;
