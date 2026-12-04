import PropTypes from "prop-types";

// `eyebrow` is accepted for older call sites but not shown: the title carries the page.
// eslint-disable-next-line no-unused-vars
export function PageHeader({ eyebrow, title, description, actions }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
                <h1 className="title">{title}</h1>
                {description && <p className="mt-1 max-w-2xl text-sm text-fg-3">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

PageHeader.propTypes = {
    eyebrow: PropTypes.string,
    title: PropTypes.node.isRequired,
    description: PropTypes.node,
    actions: PropTypes.node,
};
