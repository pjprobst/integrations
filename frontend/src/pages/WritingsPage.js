import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import API_URL from '../config';
import useTheme from '../hooks/useTheme';

const navigation = [
    ['Home', '/'],
    ['Projects', '/projects'],
    ['Videos', '/videos'],
    ['Writings', '/writings'],
    ['Readings', '/readings'],
    ['Book Time With Me', 'https://cal.com/prestonpro/chat'],
];

const dateFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    month: '2-digit',
    day: '2-digit',
    year: 'numeric'
});

function fitWritingRows(grid, writings) {
    const cards = Array.from(grid.children, (card, index) => ({
        card,
        index,
        title: card.querySelector('.writing-card-header'),
        subtitle: card.querySelector('.writing-subtitle'),
    }));

    for (const { title, subtitle } of cards) {
        title.style.removeProperty('min-height');
        subtitle.style.removeProperty('min-height');
    }

    const rows = new Map();
    for (const { card, index, title, subtitle } of cards) {
        const { top } = card.getBoundingClientRect();
        const row = rows.get(top) ?? [];
        const description = writings[index].description;
        row.push({
            index,
            title,
            subtitle,
            titleHeight: title.getBoundingClientRect().height,
            subtitleHeight: subtitle.getBoundingClientRect().height,
            descriptionLength: Array.from(description ?? '').length,
        });
        rows.set(top, row);
    }

    const limits = Array(cards.length).fill(Infinity);
    for (const row of rows.values()) {
        if (row.length < 2) continue;

        const titleHeight = Math.max(...row.map((entry) => entry.titleHeight));
        const subtitleHeight = Math.max(...row.map((entry) => entry.subtitleHeight));
        const limit = Math.min(...row.map((entry) => entry.descriptionLength));

        for (const { index, title, subtitle } of row) {
            title.style.minHeight = `${titleHeight}px`;
            subtitle.style.minHeight = `${subtitleHeight}px`;
            limits[index] = limit;
        }
    }
    return limits;
}

function truncateDescription(description, limit) {
    if (!Number.isFinite(limit)) return description;
    const characters = Array.from(description);
    return characters.length > limit
        ? `${characters.slice(0, limit - 1).join('').trimEnd()}…`
        : description;
}

function WritingsPage() {
    const gridRef = useRef(null);
    const [writings, setWritings] = useState([]);
    const [descriptionLimits, setDescriptionLimits] = useState([]);
    const [error, setError] = useState('');
    const { darkMode, themeWasToggled, toggleTheme } = useTheme();
    
    useEffect(() => {
        fetch(`${API_URL}/writings`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Failed to load writings');
                }

                return response.json();
            })
            .then(setWritings)
            .catch((fetchError) => {
                console.error(fetchError);
                setError('Unable to load writings.');
            });
    }, []);

    useLayoutEffect(() => {
        const grid = gridRef.current;
        const fit = () => {
            const limits = fitWritingRows(grid, writings);
            setDescriptionLimits((previous) => (
                previous.length === limits.length && previous.every((limit, index) => limit === limits[index])
                    ? previous
                    : limits
            ));
        };
        fit();
        window.addEventListener('resize', fit);
        return () => window.removeEventListener('resize', fit);
    }, [writings]);

    return (
        <div className="site-shell listing-shell" id="home">
            <nav className="site-nav">
                <div className="nav-links">
                    {navigation.map(([label, href]) => {
                        const isExternal = href.startsWith('http');
                        const isCurrent = href === (window.location.pathname.replace(/\/+$/, '') || '/');

                        return (
                            <a
                                href={href}
                                key={label}
                                className={isCurrent ? 'current-page' : undefined}
                                target={isExternal ? '_blank' : undefined}
                                rel={isExternal ? 'noopener noreferrer' : undefined}
                            >
                                {label}
                            </a>
                        );
                    })}
                    <button
                        className={`theme-toggle${themeWasToggled ? ' toggled' : ''}`}
                        type="button"
                        onClick={toggleTheme}
                    >
                        {darkMode ? 'Light Mode' : 'Dark Mode'}
                    </button>
                </div>
            </nav>
            <main className="listing-page">
                <h1>Writings</h1>
                {error && <p className="page-message">{error}</p>}
                <div className="writings-grid" ref={gridRef}>
                    {writings.map((writing, index) => (
                        <article className="writing-card" key={writing.url}>
                            <header>
                                <div className="writing-card-header">
                                    <h2>{writing.title}</h2>
                                    <time className="writing-meta writing-date" dateTime={new Date(writing.postedAt).toISOString()}>
                                        {dateFormatter.format(writing.postedAt).replaceAll('/', '.')}
                                    </time>
                                </div>
                                <p className="writing-meta writing-subtitle">{writing.subtitle}</p>
                            </header>
                            {writing.description && descriptionLimits[index] !== 0 && (
                                <p className="writing-description">
                                    {truncateDescription(writing.description, descriptionLimits[index])}
                                </p>
                            )}
                            <a
                                className="writing-link"
                                href={writing.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Read the full article here: ${writing.title}`}
                            >
                                Read the full article here
                            </a>
                        </article>
                    ))}
                </div>
            </main>
        </div>
    );
}

export default WritingsPage;
