// Shown instead of the app when the build-time environment is invalid.
export default function ConfigError({ errors }) {
  return (
    <main className="fatal" role="alert">
      <h1>Kinora is misconfigured</h1>
      <p>This build was created with invalid environment values:</p>
      <ul>
        {errors.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </main>
  );
}
