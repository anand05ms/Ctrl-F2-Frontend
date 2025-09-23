// App.js
import React, { useEffect, useState } from "react";
import "./App.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

function App() {
  const [teamName, setTeamName] = useState(
    sessionStorage.getItem("teamName") || ""
  );
  const [teamId, setTeamId] = useState(sessionStorage.getItem("teamId") || "");
  const [loggedIn, setLoggedIn] = useState(!!sessionStorage.getItem("teamId"));
  const [currentQuestion, setCurrentQuestion] = useState(
    parseInt(sessionStorage.getItem("currentQuestion")) || 1
  );
  const [timer, setTimer] = useState(() => {
    const saved = sessionStorage.getItem(`timer_${currentQuestion}`);
    return saved ? parseInt(saved) : 300; // 5 minutes
  });
  const [questionText, setQuestionText] = useState("");
  const [clue, setClue] = useState("");
  const [message, setMessage] = useState("");
  const [finished, setFinished] = useState(false);
  const [showClue, setShowClue] = useState(false);
  const [answer, setAnswer] = useState("");
  const [unlockedQuestions, setUnlockedQuestions] = useState(
    JSON.parse(sessionStorage.getItem("unlockedQuestions")) || [1]
  );

  // Keep sessionStorage in sync
  useEffect(() => {
    if (teamName) sessionStorage.setItem("teamName", teamName);
    if (teamId) sessionStorage.setItem("teamId", teamId);
    sessionStorage.setItem("currentQuestion", currentQuestion);
    sessionStorage.setItem(`timer_${currentQuestion}`, timer);
    sessionStorage.setItem(
      "unlockedQuestions",
      JSON.stringify(unlockedQuestions)
    );
  }, [teamName, teamId, currentQuestion, timer, unlockedQuestions]);

  // Fetch question & clue on load/change
  useEffect(() => {
    if (!loggedIn) return;

    const savedTimer = sessionStorage.getItem(`timer_${currentQuestion}`);
    setTimer(savedTimer ? parseInt(savedTimer) : 300);

    setShowClue(false);
    setClue("");
    setAnswer("");

    fetch(`${BACKEND_URL}/question/${currentQuestion}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.question) {
          setQuestionText(data.question);
          // store the clue from backend in sessionStorage for timer
          sessionStorage.setItem(`clue_${currentQuestion}`, data.clue || "");
          setMessage("");
        }
      });
  }, [currentQuestion, loggedIn]);

  // Timer countdown
  useEffect(() => {
    if (!loggedIn || finished) return;

    // Timer expired
    if (timer <= 0) {
      setShowClue(true);
      // Fetch clue from sessionStorage (already saved on question fetch)
      const savedClue = sessionStorage.getItem(`clue_${currentQuestion}`);
      setClue(savedClue || "Clue unlocked!");
      return;
    }

    const intervalId = setInterval(() => {
      setTimer((prev) => {
        const next = prev - 1;
        sessionStorage.setItem(`timer_${currentQuestion}`, next);
        return next;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [timer, currentQuestion, loggedIn, finished]);

  // Login
  const handleLogin = (e) => {
    e.preventDefault();
    if (!teamName) {
      setMessage("Team Name is required.");
      return;
    }

    fetch(`${BACKEND_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamName }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setTeamId(data.teamId);
          setLoggedIn(true);
          setUnlockedQuestions([1]);
          setCurrentQuestion(1);
          setTimer(300);
          setMessage("");
        } else {
          setMessage(data.error || "Login failed");
        }
      })
      .catch(() => setMessage("Login error"));
  };

  // Submit Answer
  const handleSubmit = (e) => {
    e.preventDefault();
    setMessage("");

    fetch(`${BACKEND_URL}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: currentQuestion,
        answer,
        teamId: parseInt(sessionStorage.getItem("teamId")),
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setMessage("Correct! Moving to next quest...");
          setClue(data.clue || "");
          setShowClue(true);

          if (!unlockedQuestions.includes(currentQuestion + 1)) {
            setUnlockedQuestions([...unlockedQuestions, currentQuestion + 1]);
          }

          if (currentQuestion < 6) {
            sessionStorage.setItem(`timer_${currentQuestion + 1}`, 300);
            setTimeout(() => {
              setCurrentQuestion(currentQuestion + 1);
              setTimer(300);
            }, 2000);
          } else {
            setFinished(true);
          }
        } else {
          setMessage("Wrong answer. Try again.");
        }
      })
      .catch(() => setMessage("Submission error"));
  };

  // Logout
  const handleLogout = () => {
    sessionStorage.clear();
    setTeamName("");
    setTeamId("");
    setLoggedIn(false);
    setCurrentQuestion(1);
    setFinished(false);
    setShowClue(false);
    setMessage("");
    setUnlockedQuestions([1]);
    setTimer(300);
    setClue("");
    setAnswer("");
  };

  // Format timer as MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  // Navigation
  const handleNext = () => {
    if (unlockedQuestions.includes(currentQuestion + 1)) {
      const nextQ = currentQuestion + 1;
      const savedTimer = sessionStorage.getItem(`timer_${nextQ}`);
      setCurrentQuestion(nextQ);
      setTimer(savedTimer ? parseInt(savedTimer) : 300);
      setShowClue(false);
      setClue("");
    }
  };

  const handleBack = () => {
    if (currentQuestion > 1) {
      const prevQ = currentQuestion - 1;
      const savedTimer = sessionStorage.getItem(`timer_${prevQ}`);
      setCurrentQuestion(prevQ);
      setTimer(savedTimer ? parseInt(savedTimer) : 300);
      setShowClue(false);
      setClue("");
    }
  };

  // UI
  if (!loggedIn) {
    return (
      <div className="App">
        <div className="content-box">
          <h1>Login</h1>
          <form onSubmit={handleLogin}>
            <input
              type="text"
              placeholder="Team Name"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              required
            />
            <button type="submit">Enter</button>
          </form>
          {message && <p style={{ color: "red" }}>{message}</p>}
        </div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="App">
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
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
          <strong>Quest {currentQuestion}:</strong>
        </p>
        <p
          className="question-text"
          dangerouslySetInnerHTML={{ __html: questionText }}
        ></p>

        <p>Clue unlocks in: {formatTime(timer)}</p>

        {/* Submit button available for Q1-Q5 */}
        {currentQuestion <= 5 && (
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Enter answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              required
            />
            <button type="submit">Submit</button>
          </form>
        )}

        {/* Display clue if timer ends or after correct answer */}
        {showClue && (
          <p>
            <strong>Clue:</strong> {clue}
          </p>
        )}

        {message && <p>{message}</p>}

        <div style={{ marginTop: "20px" }}>
          <button onClick={handleBack} disabled={currentQuestion === 1}>
            Back
          </button>
          <button
            onClick={handleNext}
            disabled={!unlockedQuestions.includes(currentQuestion + 1)}
            style={{ marginLeft: "10px" }}
          >
            Next
          </button>
          <button
            onClick={handleLogout}
            style={{ marginTop: "12px", width: "100%", backgroundColor: "red" }}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
