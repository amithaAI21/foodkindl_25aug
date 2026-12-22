from unittest.mock import patch
from rest_framework.test import APISimpleTestCase, APIRequestFactory
from . import planner as p


@patch.object(p, "api_key", return_value="test")
class PlannerTests(APISimpleTestCase):
    point = dict(latitude=12.97, longitude=77.64)

    def post(self, view, **body):
        request = APIRequestFactory().post("/", body, format="json")
        return view(request)

    @patch.object(p,"google_post")
    def test_find(self, post, key):
        place = dict(id="abc",displayName={"text":"Aladdin"}, location=self.point,types=["restaurant"])
        post.side_effect=[{"places":[]},{"places":[place,place,dict(place,id="far",location=dict(self.point,latitude=15))]}]
        result=self.post(p.find,center=self.point,term="Shawarma")
        self.assertEqual([x["id"] for x in result.data["places"]],["google-abc"])
        self.assertEqual(post.call_args.args[1]["textQuery"],"Shawarma rolls")

    @patch.object(p,"google_post")
    def test_route(self,post,key):
        post.return_value={"routes":[{"legs":[{"duration":"600s"},{"duration":"900s"}],
            "distanceMeters":5400,"polyline":{"encodedPolyline":"_p~iF~ps|U_ulLnnqC_mqNvxq`@"}}]}
        result=self.post(p.plan,start=self.point,travel_mode="bike",stops=[dict(self.point,latitude=13)])
        self.assertEqual(result.data["minutes"],25)
        self.assertEqual(post.call_args.args[1]["travelMode"],"TWO_WHEELER")
        self.assertEqual(result["Cache-Control"],"no-store")

    def test_limits(self,key):
        self.assertEqual(self.post(p.plan,start=self.point,travel_mode="car",stops=[self.point]*5).status_code,400)
        self.assertEqual(self.post(p.find,center=self.point,radius=100).status_code,400)
        self.assertEqual(self.post(p.photo,name="invalid").status_code,400)

    def test_loop(self,key):
        self.assertEqual(self.post(p.plan,start=self.point,travel_mode="walking").data["minutes"],0)

    @patch.object(p,"google_post")
    def test_closed(self,post,key):
        post.return_value={"places":[dict(id="x",location=self.point,types=["restaurant"],businessStatus="CLOSED_TEMPORARILY")]}
        self.assertEqual(self.post(p.find,center=self.point).data["places"],[])
