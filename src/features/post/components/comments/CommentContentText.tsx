import { Link } from "@tanstack/react-router";

export const renderCommentContent = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(@[a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+)/g);
    if (parts.length === 1) return <span>{text}</span>;
    return (
        <span>
            {parts.map((part, i) => {
                if (part.startsWith("@") && part.length > 1) {
                    return (
                        <Link
                            key={i}
                            to="/profile/$userId"
                            params={{ userId: part }}
                            onClick={(e) => e.stopPropagation()}
                            className="text-primary font-semibold hover:underline cursor-pointer"
                        >
                            {part}
                        </Link>
                    );
                }
                return part;
            })}
        </span>
    );
};
