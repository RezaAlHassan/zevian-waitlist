// Profile pictures of the invented sample people. The faces are generated, so they show no real person.
export default function Face({ id }) {
  return <img className="face" src={`/faces/${id}.jpg`} alt="" width="30" height="30" />;
}
