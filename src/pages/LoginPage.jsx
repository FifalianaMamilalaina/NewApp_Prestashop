/**
 * Page de connexion admin
 *
 * Formulaire simple : identifiant + mot de passe
 * Identifiants : admin / admin
 * Stocke la connexion dans localStorage.
 */
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

export default function LoginPage() {
  let [login, setLogin] = useState("");
  let [motDePasse, setMotDePasse] = useState("");
  let [erreur, setErreur] = useState("");
  let naviguer = useNavigate();

  // Quand l'utilisateur clique sur "Se connecter"
  function gererConnexion(e) {
    e.preventDefault();

    if (login === "admin" && motDePasse === "admin") {
      localStorage.setItem("estConnecte", "oui");
      naviguer("/admin"); // Aller au dashboard
    } else {
      setErreur("Identifiants incorrects");
    }
  }

  return (
    <div style={{ maxWidth: 360, margin: "80px auto", padding: 24 }}>
      <h1 style={{ marginBottom: 8 }}>Connexion</h1>
      <p style={{ color: "#666", marginBottom: 24 }}>Acces administrateur</p>

      {/* Message d'erreur */}
      {erreur && <p style={{ color: "red", marginBottom: 16 }}>{erreur}</p>}

      {/* Formulaire */}
      <form onSubmit={gererConnexion}>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", marginBottom: 4 }}>
            Identifiant
          </label>
          <input
            type="text"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            className="select-field"
            placeholder="admin"
          />
        </div>

        <div style={{ marginBottom: 24 }}>
          <label style={{ display: "block", marginBottom: 4 }}>
            Mot de passe
          </label>
          <input
            type="password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            className="select-field"
            placeholder="admin"
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%", justifyContent: "center" }}
        >
          Se connecter
        </button>
      </form>

      <p style={{ marginTop: 24, fontSize: 13 }}>
        <Link to="/boutique" style={{ color: "#888" }}>
          Retour a la boutique
        </Link>
      </p>
    </div>
  );
}
