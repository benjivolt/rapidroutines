import PropTypes from "prop-types";

export function PageHeader({ eyebrow, title, description, actions }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4 animate-rise-in">
            <div className="min-w-0">
                {eyebrow && <p className="eyebrow text-brand-600">{eyebrow}</p>}
                <h1 className="title mt-1">{title}</h1>
                {description && <p className="mt-1.5 max-w-2xl text-[15px] text-slate-600">{description}</p>}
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
