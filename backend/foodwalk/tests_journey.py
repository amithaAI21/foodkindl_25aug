"""Optional integration tests: copy into foodwalk/ and run manage.py test foodwalk.tests_journey."""
from unittest.mock import patch
from django.urls import reverse
from rest_framework.test import APISimpleTestCase

class JourneyRouteTests(APISimpleTestCase):
    def setUp(self):
        self.url = reverse("foodwalk-journey-route")
        self.data = {"origin": {"latitude": 12.96, "longitude": 77.58},
                     "destination": {"latitude": 12.97, "longitude": 77.60},
                     "travel_mode": "bike"}

    @patch("foodwalk.journey_views.google_post")
    @patch("foodwalk.journey_views.api_key", return_value="test-key")
    def test_guest_route(self, key, post):
        post.return_value = {"routes": [{"distanceMeters": 2300, "duration": "600s",
            "polyline": {"encodedPolyline": "_p~iF~ps|U_ulLnnqC_mqNvxq`@"},
            "legs": [{"steps": [{"distanceMeters": 50, "navigationInstruction": {"instructions": "Turn left"}}]}]}]}
        r = self.client.post(self.url, self.data, format="json",
                             HTTP_AUTHORIZATION="Bearer expired-or-invalid-token")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["distance_m"], 2300)
        self.assertEqual(r.data["steps"][0]["instruction"], "Turn left")
        self.assertEqual(post.call_args.args[1]["travelMode"], "TWO_WHEELER")
        self.assertEqual(r["Cache-Control"], "no-store")

    @patch("foodwalk.journey_views.google_post")
    def test_reject_invalid_coordinates(self, post):
        self.data["origin"]["latitude"] = 500
        self.assertEqual(self.client.post(self.url, self.data, format="json").status_code, 400)
        post.assert_not_called()

    @patch("foodwalk.journey_views.api_key", return_value="test-key")
    @patch("foodwalk.journey_views.google_post", return_value={"routes": []})
    def test_no_route(self, post, key):
        self.assertEqual(self.client.post(self.url, self.data, format="json").status_code, 422)

    @patch("foodwalk.journey_views.fetch_place")
    @patch("foodwalk.journey_views.api_key", return_value="test-key")
    def test_guest_restore(self, key, fetch):
        fetch.side_effect = lambda stop_id, details: {"id": stop_id, "name": "Test", "latitude": 1, "longitude": 2}
        r = self.client.post(reverse("foodwalk-journey-stops"),
                             {"ids": ["google-test1", "google-test2"]}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual([p["id"] for p in r.data["places"]], ["google-test1", "google-test2"])
