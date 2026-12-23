export async function resolveOrigin(text, id, maps) {
  const name = text.trim();
  const area = /^nagasandra(?:,\s*(?:bengaluru|bangalore|karnataka|india))*$/i.test(name);
  if (!id && !area) return null;
  try {
    const { Place, AutocompleteSuggestion } = await (await maps()).importLibrary("places");
    if (!id) {
      const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: "Nagasandra, Bengaluru, Karnataka, India", includedRegionCodes: ["in"],
        language: "en", region: "in",
      });
      const hits = suggestions.map(s => s.placePrediction).filter(p =>
        p?.placeId && /^nagasandra,\s*(bengaluru|bangalore)(?:,|$)/i.test(String(p.text))
      );
      if (hits.length !== 1) throw Error();
      id = hits[0].placeId;
    }
    const place = new Place({ id });
    await place.fetchFields({ fields: ["id","displayName","formattedAddress","location"] });
    const latitude = place.location.lat(), longitude = place.location.lng();
    if (place.id !== id || !Number.isFinite(latitude) || !Number.isFinite(longitude)) throw Error();
    if (area && (!/^nagasandra$/i.test(place.displayName?.trim()) ||
      !/\b(bengaluru|bangalore)\b/i.test(place.formattedAddress || ""))) throw Error();
    return {latitude, longitude, name: area ? "Nagasandra, Bengaluru" : name, place_id:id};
  } catch {
    throw Error("Could not confirm your starting point. Select the exact place from From suggestions or use current location.");
  }
}
