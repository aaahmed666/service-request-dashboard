// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { Pagination } from "@/components/pagination";
import { RequestProgress } from "@/components/request-progress";
import { StatusCounts } from "@/components/status-counts";
import { Button, DownloadLink, IconButton, ToggleButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Detail, DetailList, RouteStop } from "@/components/ui/detail-list";
import { Modal, ModalClose } from "@/components/ui/dialog";
import { SearchField, SelectField, TextField } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { ShareBar, StatusBadge } from "@/components/ui/status";
import { Cell, Row, RowLink, SortHeader, Table } from "@/components/ui/table";
import { Hint, Notice, PageTitle, SectionTitle, TextLink } from "@/components/ui/text";
import type { RequestPage, RequestStatus, ServiceRequest } from "@/shared/contracts";

afterEach(cleanup);

const counts = { pending: 4, accepted: 3, completed: 2, cancelled: 1 };
const at = "2027-01-04T09:00:00.000Z";
const request = (status: RequestStatus): ServiceRequest => ({
  id: "REQ-1", customer: "Mona Hassan", status, provider: null, pickup: { lat: 30, lng: 31 },
  destination: { lat: 30, lng: 31 }, createdAt: at, updatedAt: at, version: 1,
});

it("Button never submits a form by accident, and does nothing while disabled", async () => {
  const onClick = vi.fn();
  render(<><Button onClick={onClick}>Go</Button><Button disabled onClick={onClick}>Wait</Button></>);
  expect(screen.getByRole("button", { name: "Go" }).getAttribute("type")).toBe("button");
  await userEvent.click(screen.getByRole("button", { name: "Go" }));
  await userEvent.click(screen.getByRole("button", { name: "Wait" }));
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("TextField and SelectField can be found by their label and used", async () => {
  const onChange = vi.fn();
  render(<><TextField label="Email" name="email" /><SelectField aria-label="Status" onChange={onChange}><option>All</option><option>Pending</option></SelectField></>);
  await userEvent.type(screen.getByLabelText("Email"), "a@example.com");
  expect(screen.getByLabelText<HTMLInputElement>("Email").value).toBe("a@example.com");
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Status" }), "Pending");
  expect(onChange).toHaveBeenCalledTimes(1);
});

it("StatusBadge writes the status in words", () => {
  render(<StatusBadge label="Pending" color="#a15c07" />);
  expect(screen.getByText("Pending")).toBeTruthy();
});

it("the loading, empty and error states say what happened, and retry when asked", async () => {
  const onRetry = vi.fn();
  render(<><LoadingState label="Loading requests…" /><EmptyState title="Nothing here" /><ErrorState title="Did not load" message="No answer." onRetry={onRetry} /></>);
  expect(screen.getByRole("status").textContent).toBe("Loading requests…");
  expect(screen.getByText("Nothing here")).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toContain("No answer.");
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

it("StatusCounts filters by a status, and clears the filter on a second click", async () => {
  const onSelect = vi.fn();
  const view = render(<StatusCounts counts={counts} onSelect={onSelect} />);
  await userEvent.click(screen.getByRole("button", { name: /Pending/ }));
  view.rerender(<StatusCounts counts={counts} selected="pending" onSelect={onSelect} />);
  expect(screen.getByRole("button", { name: /Pending/ }).getAttribute("aria-pressed")).toBe("true");
  await userEvent.click(screen.getByRole("button", { name: /Pending/ }));
  expect(onSelect.mock.calls).toEqual([["pending"], [undefined]]);
});

it("Pagination stops at both ends and changes the page size", async () => {
  const onChange = vi.fn();
  const page: RequestPage = { items: [], page: 1, pageSize: 10, pageCount: 1, total: 7, counts };
  render(<Pagination page={page} onChange={onChange} />);
  expect(screen.getByRole("status").textContent).toBe("1 to 7 of 7");
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Previous" }).disabled).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Next" }).disabled).toBe(true);
  await userEvent.selectOptions(screen.getByRole("combobox"), "25");
  expect(onChange).toHaveBeenCalledWith({ pageSize: 25 });
});

it.each([
  ["pending", ["Pending", "Accepted", "Completed"]],
  ["completed", ["Pending", "Accepted", "Completed"]],
  ["cancelled", ["Pending", "Cancelled"]],
] as const)("RequestProgress marks the current step of a %s request", (status, steps) => {
  render(<RequestProgress request={request(status)} />);
  const items = screen.getAllByRole("listitem");
  expect(items.map((item, index) => within(item).getByText(steps[index]!).textContent)).toEqual(steps);
  expect(items.filter((item) => item.getAttribute("aria-current") === "step").map((item) => item.textContent?.toLowerCase())).toEqual([expect.stringContaining(status)]);
});

it("the other buttons have a name, a pressed state and a real download link", async () => {
  const onClick = vi.fn();
  render(<><IconButton label="Close" onClick={onClick} /><ToggleButton pressed onClick={onClick}>Nile</ToggleButton><DownloadLink href="/file">Export</DownloadLink></>);
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  await userEvent.click(screen.getByRole("button", { name: "Nile", pressed: true }));
  expect(onClick).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("link", { name: "Export" }).hasAttribute("download")).toBe(true);
});

it("SearchField offers its shortcut while empty and a clear button while filled", async () => {
  const onClear = vi.fn();
  const field = (value: string) => <SearchField aria-label="Search" shortcut="/" value={value} onChange={() => {}} onClear={onClear} />;
  const view = render(field(""));
  expect(screen.getByText("/")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
  view.rerender(field("mona"));
  expect(screen.queryByText("/")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(onClear).toHaveBeenCalledTimes(1);
});

it("Notice interrupts only when something went wrong", () => {
  render(<><Notice>Saved.</Notice><Notice tone="warning">Too late.</Notice><Notice tone="error">Failed.</Notice><Hint>Quiet.</Hint></>);
  expect(screen.getByRole("status").textContent).toBe("Saved.");
  expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toEqual(["Too late.", "Failed."]);
});

it("titles, links and cards keep the right element", () => {
  render(<Card as="section" aria-label="Box"><PageTitle>One</PageTitle><SectionTitle>Two</SectionTitle><TextLink href="/">Home</TextLink></Card>);
  const box = within(screen.getByRole("region", { name: "Box" }));
  expect(box.getByRole("heading", { level: 1 }).textContent).toBe("One");
  expect(box.getByRole("heading", { level: 2 }).textContent).toBe("Two");
  expect(box.getByRole("link", { name: "Home" }).getAttribute("href")).toBe("/");
});

it("a detail list pairs every label with its value", () => {
  render(<DetailList><Detail label="Customer">Mona</Detail><RouteStop label="Pickup" color="#000" last>30, 31</RouteStop></DetailList>);
  expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["Customer", "Pickup"]);
  expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual(["Mona", "30, 31"]);
});

it("Table tells screen readers which column is sorted", async () => {
  const onSort = vi.fn();
  render(
    <Table label="List" head={<tr><SortHeader sorted="desc" onSort={onSort}>Created</SortHeader><SortHeader sorted={false}>Name</SortHeader></tr>}>
      <Row><Cell><RowLink href="/requests/1">One</RowLink></Cell><Cell>Two</Cell></Row>
    </Table>,
  );
  expect(screen.getAllByRole("columnheader").map((header) => header.getAttribute("aria-sort"))).toEqual(["descending", null]);
  await userEvent.click(screen.getByRole("button", { name: "Created" }));
  expect(onSort).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("link", { name: "One" })).toBeTruthy();
});

it("ShareBar draws one part per value and stays hidden from screen readers", () => {
  const { container } = render(<ShareBar parts={[{ id: "a", value: 3, color: "red" }, { id: "b", value: 1, color: "blue" }]} />);
  const bar = container.firstElementChild!;
  expect(bar.getAttribute("aria-hidden")).toBe("true");
  expect([...bar.children].map((part) => (part as HTMLElement).style.flexGrow)).toEqual(["3", "1"]);
});

it("Modal asks to open from its trigger, and to close from its button and Escape", async () => {
  const onOpenChange = vi.fn();
  const modal = (open: boolean) => (
    <Modal open={open} onOpenChange={onOpenChange} trigger={<Button>Open</Button>} title="Sure?" description="No way back."><ModalClose><Button>Keep</Button></ModalClose></Modal>
  );
  const view = render(modal(false));
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  view.rerender(modal(true));
  expect(screen.getByRole("dialog", { name: "Sure?" }).textContent).toContain("No way back.");
  await userEvent.click(screen.getByRole("button", { name: "Keep" }));
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange.mock.calls).toEqual([[true], [false], [false]]);
});
