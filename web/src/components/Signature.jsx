const EMAIL = "iangonzalezgarciaa@gmail.com";
const LINKEDIN = "https://www.linkedin.com/in/ian-ignacio-gonz%C3%A1lez-garcia-3857533a7/";

export default function Signature() {
  return (
    <p className="signature">
      <b>¿Te gustó este modelo? Contáctame:</b>{" "}
      Ian González García, programador ·{" "}
      <a href={`mailto:${EMAIL}`}>{EMAIL}</a> ·{" "}
      <a href={LINKEDIN} target="_blank" rel="noopener noreferrer">LinkedIn</a>
    </p>
  );
}
