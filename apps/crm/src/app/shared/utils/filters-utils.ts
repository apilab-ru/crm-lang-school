export function filterByString(input, search): boolean {
  if (!search) {
    return true;
  }
  if (!input) {
    return false;
  }
  const itemName = input.toLowerCase();
  const filterName = search.toLowerCase().trim();
  return itemName.indexOf(filterName) > -1;
}

export function findById(id: number) {
  return (item) => item.id === id;
}

export function filterByIds(ids?: number[]) {
  return (item) => {
    return ids ? !!ids.find(it => it === item.id) : false;
  };
}
