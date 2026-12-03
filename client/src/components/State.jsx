import Button from "./ui/Button";
import Icon from "./ui/Icon";

export function EmptyState({
  icon = "film",
  title,
  text,
  action,
  heading = "h2",
}) {
  const Heading = heading;
  return (
    <div className="state">
      <span className="state__icon">
        <Icon name={icon} size={32} />
      </span>
      <Heading className="state__title">{title}</Heading>
      {text && <p className="state__text">{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({
  onRetry,
  text = "We could not load this. Check your connection and try again.",
}) {
  return (
    <div className="state" role="alert">
      <span className="state__icon">
        <Icon name="alert" size={32} />
      </span>
      <h2 className="state__title">Something went wrong</h2>
      <p className="state__text">{text}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
