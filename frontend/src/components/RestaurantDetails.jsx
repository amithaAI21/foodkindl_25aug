
import { useEffect, useState } from 'react';
import api from '../api';
import './RestaurantDetails.css';

export default function RestaurantDetails({ place }) {

    const placeId = place?.place_id;

    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {

        let active = true;

        setDetails(null);
        setError('');
        setLoading(false);

        if (!placeId) return;

        setLoading(true);

        api.get('/foodwalk/restaurant-details/', {
            params: {
                place_id: placeId,
            },
            timeout: 20000,
        })
        .then(response => {
            if (active) {
                setDetails(response.data);
            }
        })
        .catch(() => {
            if (active) {
                setError(
                    'Additional restaurant details are unavailable.'
                );
            }
        })
        .finally(() => {
            if (active) {
                setLoading(false);
            }
        });

        return () => {
            active = false;
        };

    }, [placeId]);

    const info = {
        ...place,
        ...details,
    };

    const safeUrl = value => {
        try {
            const url = new URL(value);
            return ['https:', 'http:'].includes(url.protocol)
                ? url.href
                : null;
        } catch {
            return null;
        }
    };

    const website = safeUrl(info.website);
    const mapsUrl = safeUrl(info.google_maps_url);

    const phone = String(
        info.international_phone || info.phone || ''
    ).replace(/[^\d+]/g, '');

    return (
        <div className="fk-restaurant-details">

            {info.cuisine && (
                <p className="fk-rd-cuisine">
                    🍽️ {info.cuisine}
                </p>
            )}

            {info.rating != null && (
                <p className="fk-rd-rating">
                    ⭐ {info.rating}
                    {info.review_count != null &&
                        ` (${info.review_count} reviews)`}
                </p>
            )}

            {info.open_now != null && (
                <p className={
                    info.open_now
                        ? 'fk-rd-open'
                        : 'fk-rd-closed'
                }>
                    {info.open_now
                        ? '● Open now'
                        : '● Closed now'}
                </p>
            )}

            {loading && (
                <p className="fk-rd-loading">
                    Loading restaurant details…
                </p>
            )}

            {error && (
                <p className="fk-rd-error">{error}</p>
            )}

            {info.address && (
                <p>📍 {info.address}</p>
            )}

            {info.phone && phone && (
                <p>
                    📞 <a href={`tel:${phone}`}>
                        {info.phone}
                    </a>
                </p>
            )}

            {website && (
                <p>
                    🌐 <a
                        href={website}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Visit restaurant website ↗
                    </a>
                </p>
            )}

            {info.price_level && (
                <p>💰 {info.price_level}</p>
            )}

            {info.description && (
                <p>{info.description}</p>
            )}

            <div className="fk-rd-services">

                {info.vegetarian_food === true && (
                    <span>🥬 Vegetarian options</span>
                )}

                {info.dine_in === true && (
                    <span>🍽 Dine-in</span>
                )}

                {info.takeaway === true && (
                    <span>🥡 Takeaway</span>
                )}

                {info.delivery === true && (
                    <span>🛵 Delivery</span>
                )}

            </div>

            {info.opening_hours?.length > 0 && (
                <details className="fk-rd-hours">
                    <summary>🕒 Opening hours</summary>

                    {info.opening_hours.map((day, index) => (
                        <p key={index}>{day}</p>
                    ))}

                </details>
            )}

            {mapsUrl && (
                <a
                    className="fk-rd-maps-button"
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    View on Google Maps ↗
                </a>
            )}

            {details && (
                <small className="fk-rd-source">
                    Restaurant details from Google Maps
                </small>
            )}

        </div>
    );
}
